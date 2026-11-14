"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  Bell,
  BellRing,
  CalendarClock,
  Settings2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useDeliveryNotifications } from "@/context/DeliveryNotificationsContext";
import { formatDate } from "@/lib/utils";

const leadTimeOptions = [
  { value: 0, label: "el día de entrega" },
  { value: 1, label: "1 día antes" },
  { value: 2, label: "2 días antes" },
  { value: 3, label: "3 días antes" },
  { value: 7, label: "7 días antes" },
  { value: 14, label: "14 días antes" },
];

export function DeliveryNotificationBell() {
  const {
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
  } = useDeliveryNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const [panelPosition, setPanelPosition] = useState({ top: 64, right: 12 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const button = buttonRef.current;
      if (!button) return;
      const bounds = button.getBoundingClientRect();
      const panelWidth = Math.min(384, window.innerWidth - 24);
      const maxRight = window.innerWidth - panelWidth - 12;
      setPanelPosition({
        top: Math.min(bounds.bottom + 8, window.innerHeight - 80),
        right: Math.max(12, Math.min(window.innerWidth - bounds.right, maxRight)),
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !buttonRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div>
      <button
        ref={buttonRef}
        type="button"
        aria-label={
          alerts.length
            ? `Notificaciones de entrega: ${alerts.length}`
            : "Notificaciones de entrega"
        }
        aria-expanded={isOpen}
        aria-controls="delivery-notification-panel"
        onClick={() => setIsOpen((open) => !open)}
        className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-atelier-200 bg-white text-atelier-800 transition-colors hover:bg-atelier-100 focus:outline-none focus:ring-2 focus:ring-atelier-500"
      >
        {isRinging ? (
          <BellRing
            className="h-5 w-5 origin-top animate-bell-ring"
            aria-hidden="true"
          />
        ) : (
          <Bell className="h-5 w-5" aria-hidden="true" />
        )}
        {alerts.length > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-amber-700 px-1 text-[10px] font-bold leading-none text-white">
            {alerts.length > 9 ? "9+" : alerts.length}
          </span>
        )}
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
        <section
          ref={panelRef}
          id="delivery-notification-panel"
          aria-label="Notificaciones de entrega"
          style={{ top: panelPosition.top, right: panelPosition.right }}
          className="fixed z-[100] w-[min(24rem,calc(100vw-1.5rem))] max-h-[min(34rem,calc(100dvh-1.5rem))] overflow-hidden rounded-2xl border border-atelier-200 bg-white shadow-xl"
        >
          <header className="flex items-start justify-between gap-3 border-b border-atelier-100 px-4 py-3.5">
            <div className="min-w-0">
              <h2 className="font-serif text-base font-bold text-atelier-950">
                Notificaciones
              </h2>
              <p className="mt-0.5 text-xs text-atelier-600">
                {alerts.length
                  ? `${alerts.length} entrega${alerts.length === 1 ? "" : "s"} requiere${alerts.length === 1 ? "" : "n"} atención`
                  : "No hay entregas próximas que requieran atención"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              className="min-h-10 rounded-lg px-2 text-xs font-semibold text-atelier-700 hover:bg-atelier-100 disabled:opacity-50"
            >
              Actualizar
            </button>
          </header>

          <div className="max-h-64 overflow-y-auto overscroll-contain">
            {error && (
              <p role="alert" className="m-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </p>
            )}
            {loading && alerts.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-atelier-500">
                Cargando notificaciones…
              </p>
            ) : alerts.length === 0 ? (
              <div className="px-4 py-7 text-center">
                <CalendarClock className="mx-auto h-6 w-6 text-atelier-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-atelier-800">
                  Todo al día
                </p>
                <p className="mt-1 text-xs text-atelier-500">
                  Aquí aparecerán las entregas vencidas o próximas.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-atelier-100">
                {alerts.map((pedido) => (
                  <li key={pedido.id}>
                    <Link
                      href="/calendario"
                      onClick={() => setIsOpen(false)}
                      className="block px-4 py-3 transition-colors hover:bg-atelier-50 focus:bg-atelier-50 focus:outline-none"
                    >
                      <span className="block truncate text-sm font-semibold text-atelier-950">
                        {pedido.titulo}
                      </span>
                      <span className="mt-1 flex items-center justify-between gap-2 text-xs text-atelier-600">
                        <span className="truncate">
                          {pedido.cliente_nombre || "Cliente"}
                        </span>
                        <time className="shrink-0 font-medium">
                          {formatDate(pedido.fecha_entrega)}
                        </time>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <footer className="space-y-3 border-t border-atelier-100 bg-atelier-50/70 px-4 py-3.5">
            <label className="flex min-h-11 items-center justify-between gap-3 text-sm text-atelier-800">
              <span className="flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-atelier-600" aria-hidden="true" />
                Avisarme
              </span>
              <select
                aria-label="Cuándo avisar antes de la entrega"
                value={settings.daysBefore}
                disabled={savingSettings || !settings.enabled}
                onChange={(event) =>
                  void saveSettings({ daysBefore: Number(event.target.value) })
                }
                className="max-w-[11rem] rounded-lg border border-atelier-300 bg-white px-2.5 py-2 text-xs font-medium text-atelier-900 focus:outline-none focus:ring-2 focus:ring-atelier-500 disabled:opacity-50"
              >
                {leadTimeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center justify-between gap-3">
              <label className="flex min-h-11 items-center gap-2 text-xs font-medium text-atelier-700">
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  disabled={savingSettings || loading}
                  onChange={(event) =>
                    void saveSettings({ enabled: event.target.checked })
                  }
                  className="h-4 w-4 rounded border-atelier-300 accent-atelier-900"
                />
                Avisos activos
              </label>
              <button
                type="button"
                onClick={() => void toggleSound()}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs font-medium text-atelier-700 hover:bg-atelier-100 focus:outline-none focus:ring-2 focus:ring-atelier-500"
                aria-pressed={soundEnabled}
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
                Sonido {soundEnabled ? "activo" : "desactivado"}
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-atelier-500">
              La campana y el sonido opcional se repiten cada 15 minutos mientras haya avisos.
            </p>
          </footer>
        </section>,
        document.body
      )}
    </div>
  );
}
