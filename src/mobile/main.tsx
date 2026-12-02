import React, { Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Cloud,
  CloudOff,
  RefreshCw,
  Scissors,
} from "lucide-react";
import WorkspaceLayout from "@/app/(workspace)/layout";
import { cacheResponse, getMobileDatabase, getOfflineStatus, getQueuedMutations, type OfflineStatus, type QueuedMutation } from "./database";
import { installOfflineApi, resolveQueuedMutation, synchronizeQueuedMutations } from "./offline-api";
import { getSessionToken, restoreSession, saveSession } from "./session";
import { PasswordField } from "@/components/auth/PasswordField";
import "../app/globals.css";
import "./mobile.css";

const API_URL = import.meta.env.VITE_API_URL;
const ClientesPage = lazy(() => import("@/app/(workspace)/clientes/page"));
const PedidosPage = lazy(() => import("@/app/(workspace)/pedidos/page"));
const FinancieraPage = lazy(() => import("@/app/(workspace)/financiera/page"));
const CalendarioPage = lazy(() => import("@/app/(workspace)/calendario/page"));

function installCsrfCookieForSharedForms(): void {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const token = btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  const secure = window.location.protocol === "https:";
  const cookieName = secure ? "__Host-atelier_csrf" : "atelier_csrf";
  document.cookie = `${cookieName}=${token}; Path=/; SameSite=Lax${secure ? "; Secure" : ""}`;
}

function MobileLogin({
  onLogin,
  notice,
}: {
  onLogin: () => void;
  notice?: string;
}) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/auth/mobile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result: unknown = await response.json();
      if (
        !response.ok ||
        !result ||
        typeof result !== "object" ||
        !("token" in result) ||
        typeof result.token !== "string"
      ) {
        throw new Error(
          result && typeof result === "object" && "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "No se pudo iniciar sesión."
        );
      }
      await saveSession(result.token);
      onLogin();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo conectar con el servidor."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page min-h-full overflow-y-auto">
      <div className="login-sheet">
        <section className="login-story" aria-labelledby="mobile-login-title">
          <div className="login-brand">
            <span className="login-mark"><Scissors className="h-5 w-5 -rotate-45" /></span>
            <span>Nodriza Atelier</span>
          </div>
          <div className="login-story-copy">
            <p className="login-eyebrow">Gestión de atelier · Android</p>
            <h1 id="mobile-login-title">Tu taller, también sin conexión.</h1>
            <p className="login-intro">
              Inicia sesión una vez para guardar datos cifrados en este dispositivo.
              Los cambios pendientes se enviarán al servidor al volver a conectarte.
            </p>
            <ul className="login-module-list" aria-label="Módulos del atelier">
              <li>Clientes</li><li>Pedidos</li><li>Calendario</li><li>Financiera</li>
            </ul>
          </div>
        </section>
        <section className="login-entry" aria-labelledby="mobile-sign-in-heading">
          <div className="login-form-wrap">
            <h2 id="mobile-sign-in-heading">Bienvenida/o</h2>
            <p className="login-form-description">Conéctate al servidor para iniciar sesión.</p>
            {notice && <p className="login-error" role="status">{notice}</p>}
            <form
              action={`${API_URL}/api/auth/mobile`}
              method="post"
              aria-labelledby="mobile-sign-in-heading"
              className="login-form"
              onSubmit={submit}
            >
              <label htmlFor="mobile-username">Usuario</label>
              <input
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                id="mobile-username"
                name="username"
                spellCheck={false}
                type="text"
                enterKeyHint="next"
                maxLength={64}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
              <label htmlFor="mobile-password">Contraseña</label>
              <PasswordField
                id="mobile-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              {error && <p className="login-error" role="alert">{error}</p>}
              <button className="login-submit" type="submit" disabled={busy}>
                {busy ? "Verificando acceso…" : "Ingresar al taller"}
              </button>
            </form>
            <p className="login-privacy">El token se guarda en el almacenamiento seguro de Android.</p>
          </div>
        </section>
      </div>
    </main>
  );
}

function MobileApp() {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [pathname, setPathname] = useState(window.location.pathname);
  const [status, setStatus] = useState<OfflineStatus>({ queued: 0, conflicts: 0 });
  const [mutations, setMutations] = useState<QueuedMutation[]>([]);
  const [syncError, setSyncError] = useState("");
  const [startupError, setStartupError] = useState("");
  const [syncing, setSyncing] = useState(false);

  async function refreshStatus() {
    const [nextStatus, nextMutations] = await Promise.all([
      getOfflineStatus(),
      getQueuedMutations(),
    ]);
    setStatus(nextStatus);
    setMutations(nextMutations.filter((mutation) => mutation.status === "conflict"));
  }

  async function sync() {
    setSyncing(true);
    setSyncError("");
    try {
      await synchronizeQueuedMutations();
      await refreshStatus();
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : "Error al sincronizar.");
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    void (async () => {
      try {
        await getMobileDatabase();
        installCsrfCookieForSharedForms();
        const restoredToken = await restoreSession();
        setToken(restoredToken);
        installOfflineApi();
        if (window.location.pathname === "/") {
          window.history.replaceState(null, "", "/clientes");
          setPathname("/clientes");
        }
        setReady(true);
      } catch (error) {
        console.error("No se pudo iniciar la base SQLite del dispositivo:", error);
        setStartupError(
          error instanceof Error
            ? `No se pudo abrir la base local cifrada: ${error.message}`
            : "No se pudo abrir la base local cifrada."
        );
        setReady(true);
      }
    })();

    const updatePath = () => setPathname(window.location.pathname);
    const updateSession = () => setToken(getSessionToken());
    const showSyncError = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === "string") {
        setSyncError(event.detail);
      }
    };
    const updateStatus = () => {
      void refreshStatus().catch((error: unknown) =>
        console.error("No se pudo consultar la cola de sincronización:", error)
      );
    };
    const handleOnline = () => {
      void sync();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void sync();
      }
    };
    window.addEventListener("popstate", updatePath);
    window.addEventListener("mobile:auth-changed", updateSession);
    window.addEventListener("mobile:sync-error", showSyncError);
    window.addEventListener("mobile:queue-changed", updateStatus);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", updateStatus);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("popstate", updatePath);
      window.removeEventListener("mobile:auth-changed", updateSession);
      window.removeEventListener("mobile:sync-error", showSyncError);
      window.removeEventListener("mobile:queue-changed", updateStatus);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", updateStatus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!ready || !token) return;
    void refreshStatus().catch((error: unknown) =>
      console.error("No se pudo consultar la cola de sincronización:", error)
    );
    if (navigator.onLine) void sync();
  }, [ready, token]);

  if (!ready) {
    return <main className="grid min-h-full place-items-center">Abriendo el taller…</main>;
  }
  if (startupError) {
    return (
      <main className="grid min-h-full place-items-center p-6 text-center">
        <div className="max-w-md space-y-3">
          <h1 className="text-lg font-semibold">No se pudo iniciar Nodriza Atelier</h1>
          <p role="alert" className="text-sm text-red-800">{startupError}</p>
          <button
            className="rounded-lg bg-atelier-900 px-4 py-2 text-sm text-white"
            onClick={() => window.location.reload()}
          >
            Reintentar
          </button>
        </div>
      </main>
    );
  }
  if (!token || pathname === "/login") {
    return (
      <MobileLogin
        notice={syncError}
        onLogin={() => {
          setToken(getSessionToken());
          window.history.replaceState(null, "", "/clientes");
          setPathname("/clientes");
        }}
      />
    );
  }

  const Page =
    pathname === "/pedidos"
      ? PedidosPage
      : pathname === "/calendario"
        ? CalendarioPage
        : pathname === "/financiera"
          ? FinancieraPage
          : ClientesPage;

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-atelier-200 bg-white px-4 py-2 text-xs">
        <span className="inline-flex items-center gap-2">
          {navigator.onLine ? <Cloud size={15} /> : <CloudOff size={15} />}
          {navigator.onLine ? "Conectado" : "Sin conexión"}
          {status.queued > 0 && ` · ${status.queued} pendiente(s)`}
          {status.conflicts > 0 && ` · ${status.conflicts} conflicto(s)`}
        </span>
        <button
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-atelier-800 disabled:opacity-50"
          type="button"
          onClick={() => void sync()}
          disabled={!navigator.onLine || syncing}
        >
          <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
          Sincronizar
        </button>
      </div>
      {syncError && <p role="status" className="bg-amber-50 px-4 py-2 text-xs text-amber-900">{syncError}</p>}
      {mutations.length > 0 && (
        <section aria-label="Conflictos de sincronización" className="space-y-2 bg-amber-50 px-4 py-3">
          <p className="text-sm font-semibold">Hay cambios que también se editaron en el servidor.</p>
          {mutations.map((mutation) => (
            <div key={mutation.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-2 text-xs">
              <span className="min-w-0 flex-1 truncate">{mutation.url}</span>
              <details className="basis-full">
                <summary>Comparar versiones y motivo</summary>
                <div className="grid gap-2 pt-2 sm:grid-cols-2">
                  <div>
                    <p className="font-semibold">Este dispositivo</p>
                    <pre className="max-h-40 overflow-auto whitespace-pre-wrap">{mutation.body ?? "Sin contenido"}</pre>
                  </div>
                  <div>
                    <p className="font-semibold">Servidor</p>
                    <pre className="max-h-40 overflow-auto whitespace-pre-wrap">{mutation.serverBody ?? "Sin contenido"}</pre>
                  </div>
                </div>
              </details>
              <button
                className="rounded border border-atelier-300 px-2 py-1"
                onClick={() => void resolveConflict(mutation, "server")}
              >
                {mutation.conflictType === "rejected"
                  ? "Descartar cambio local"
                  : "Usar servidor"}
              </button>
              {mutation.conflictType === "version" && (
                <button
                  className="rounded bg-atelier-900 px-2 py-1 text-white"
                  onClick={() => void resolveConflict(mutation, "local")}
                >
                  Mantener este dispositivo
                </button>
              )}
            </div>
          ))}
        </section>
      )}
      <div className="min-h-0 flex-1">
        <WorkspaceLayout>
          <Suspense fallback={<div className="p-6 text-sm">Abriendo módulo…</div>}>
            <Page />
          </Suspense>
        </WorkspaceLayout>
      </div>
    </div>
  );

  async function resolveConflict(
    mutation: QueuedMutation,
    choice: "local" | "server"
  ) {
    try {
      await resolveQueuedMutation(mutation, choice);
      await refreshStatus();
      await sync();
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : "No se pudo resolver el conflicto.");
    }
  }
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <MobileApp />
  </React.StrictMode>
);
