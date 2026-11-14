"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ConfiguracionAvisos, Pedido } from "@/lib/types";
import { getCsrfToken } from "@/lib/csrf";

const REFRESH_INTERVAL = 5 * 60 * 1000;
const REMINDER_INTERVAL = 15 * 60 * 1000;

const defaultSettings: ConfiguracionAvisos = {
  enabled: true,
  daysBefore: 1,
};

interface DeliveryNotificationsContextValue {
  alerts: Pedido[];
  settings: ConfiguracionAvisos;
  loading: boolean;
  savingSettings: boolean;
  error: string;
  soundEnabled: boolean;
  isRinging: boolean;
  refresh: () => Promise<void>;
  saveSettings: (updates: Partial<ConfiguracionAvisos>) => Promise<void>;
  toggleSound: () => Promise<void>;
}

const DeliveryNotificationsContext =
  createContext<DeliveryNotificationsContextValue | null>(null);

function getLocalDate() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function playChime(context: AudioContext) {
  const now = context.currentTime;
  [880, 1174.66].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = now + index * 0.16;
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.44);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  });
}

export function DeliveryNotificationsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isRinging, setIsRinging] = useState(false);
  const audioContext = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef(false);
  const ringTimeout = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    setError("");
    try {
      const [ordersResponse, settingsResponse] = await Promise.all([
        fetch("/api/pedidos"),
        fetch("/api/calendario/config"),
      ]);
      if (!ordersResponse.ok || !settingsResponse.ok) {
        throw new Error("No se pudieron cargar las notificaciones de entrega.");
      }
      const [ordersData, settingsData] = await Promise.all([
        ordersResponse.json() as Promise<Pedido[]>,
        settingsResponse.json() as Promise<ConfiguracionAvisos>,
      ]);
      setPedidos(ordersData);
      setSettings(settingsData);
    } catch (requestError) {
      console.error("Error loading delivery notifications:", requestError);
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Error al cargar las notificaciones."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(), REFRESH_INTERVAL);
    return () => window.clearInterval(interval);
  }, [refresh]);

  const alerts = useMemo(() => {
    if (!settings.enabled) return [];
    const latestNoticeDate = new Date(`${getLocalDate()}T00:00:00`);
    latestNoticeDate.setDate(latestNoticeDate.getDate() + settings.daysBefore);
    const latestDate = [
      latestNoticeDate.getFullYear(),
      String(latestNoticeDate.getMonth() + 1).padStart(2, "0"),
      String(latestNoticeDate.getDate()).padStart(2, "0"),
    ].join("-");

    return pedidos
      .filter(
        (pedido) =>
          pedido.estado !== "entregado" &&
          pedido.estado !== "cancelado" &&
          pedido.fecha_entrega <= latestDate
      )
      .sort((a, b) => a.fecha_entrega.localeCompare(b.fecha_entrega));
  }, [pedidos, settings]);

  useEffect(() => {
    if (alerts.length === 0) return;

    const interval = window.setInterval(() => {
      setIsRinging(true);
      if (ringTimeout.current) window.clearTimeout(ringTimeout.current);
      ringTimeout.current = window.setTimeout(() => setIsRinging(false), 1400);

      if (soundEnabledRef.current && audioContext.current) {
        try {
          playChime(audioContext.current);
        } catch (playError) {
          console.error("Could not play delivery reminder sound:", playError);
          setError("No se pudo reproducir el sonido de notificación.");
          soundEnabledRef.current = false;
          setSoundEnabled(false);
        }
      }
    }, REMINDER_INTERVAL);

    return () => {
      window.clearInterval(interval);
      if (ringTimeout.current) {
        window.clearTimeout(ringTimeout.current);
        ringTimeout.current = null;
      }
      setIsRinging(false);
    };
  }, [alerts.length]);

  const saveSettings = useCallback(
    async (updates: Partial<ConfiguracionAvisos>) => {
      const nextSettings = { ...settings, ...updates };
      setSavingSettings(true);
      setError("");
      try {
        const response = await fetch("/api/calendario/config", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": getCsrfToken(),
          },
          body: JSON.stringify(nextSettings),
        });
        const data = (await response.json()) as
          | ConfiguracionAvisos
          | { error?: string };
        if (!response.ok) {
          throw new Error(
            "error" in data
              ? data.error || "No se pudo guardar la configuración."
              : "No se pudo guardar la configuración."
          );
        }
        setSettings(data as ConfiguracionAvisos);
      } catch (requestError) {
        console.error("Error saving delivery notification settings:", requestError);
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Error al guardar la configuración."
        );
      } finally {
        setSavingSettings(false);
      }
    },
    [settings]
  );

  const toggleSound = useCallback(async () => {
    if (soundEnabledRef.current) {
      soundEnabledRef.current = false;
      setSoundEnabled(false);
      return;
    }

    try {
      const Context = window.AudioContext;
      if (!Context) throw new Error("Este navegador no permite reproducir avisos sonoros.");
      const context = audioContext.current ?? new Context();
      audioContext.current = context;
      await context.resume();
      soundEnabledRef.current = true;
      setSoundEnabled(true);
      setError("");
    } catch (soundError) {
      console.error("Could not enable delivery reminder sound:", soundError);
      setError(
        soundError instanceof Error
          ? soundError.message
          : "No se pudo activar el sonido de notificación."
      );
    }
  }, []);

  useEffect(
    () => () => {
      if (ringTimeout.current) window.clearTimeout(ringTimeout.current);
      if (audioContext.current) void audioContext.current.close();
    },
    []
  );

  const value = useMemo(
    () => ({
      alerts,
      settings,
      loading,
      savingSettings,
      error,
      soundEnabled,
      isRinging,
      refresh,
      saveSettings,
      toggleSound,
    }),
    [
      alerts,
      settings,
      loading,
      savingSettings,
      error,
      soundEnabled,
      isRinging,
      refresh,
      saveSettings,
      toggleSound,
    ]
  );

  return (
    <DeliveryNotificationsContext.Provider value={value}>
      {children}
    </DeliveryNotificationsContext.Provider>
  );
}

export function useDeliveryNotifications() {
  const context = useContext(DeliveryNotificationsContext);
  if (!context) {
    throw new Error(
      "useDeliveryNotifications must be used within a DeliveryNotificationsProvider"
    );
  }
  return context;
}
