"use client";

import { useState, type FormEvent } from "react";
import { PasswordField } from "@/components/auth/PasswordField";

function getLoginError(error: string | undefined): string | null {
  switch (error) {
    case "invalid":
      return "Usuario o contraseña incorrectos. Verifica los datos e inténtalo de nuevo.";
    case "setup":
      return "El acceso de administración no está configurado. Contacta a quien administra el servidor.";
    case "origin":
      return "No se pudo validar el origen de la solicitud. Recarga la página e inténtalo de nuevo.";
    case "server":
      return "No se pudo completar el inicio de sesión. Inténtalo de nuevo.";
    case undefined:
      return null;
    default:
      return "No se pudo completar el inicio de sesión. Inténtalo de nuevo.";
  }
}

export function LoginForm({
  nextPath,
  initialError,
}: {
  nextPath: string;
  initialError?: string;
}) {
  const [error, setError] = useState(() => getLoginError(initialError));
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError(null);
    setIsSubmitting(true);
    setStatus("Verificando tus credenciales…");

    try {
      const body = new URLSearchParams();
      new FormData(form).forEach((value, key) =>
        body.set(key, value.toString())
      );
      const response = await fetch(form.action, {
        method: "POST",
        body,
        credentials: "same-origin",
      });

      if (response.redirected) {
        const destination = new URL(response.url);
        if (destination.pathname !== "/login") {
          setStatus("Acceso correcto. Abriendo el taller…");
          window.location.assign(destination.href);
          return;
        }

        const nextError = destination.searchParams.get("error") ?? undefined;
        setError(getLoginError(nextError));
        setStatus("");
      } else {
        setError(
          "No se pudo completar el inicio de sesión. Revisa tu conexión e inténtalo de nuevo."
        );
        setStatus("");
      }
    } catch {
      setError(
        "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo."
      );
      setStatus("");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      action="/api/auth/login"
      method="post"
      className="login-form"
      onSubmit={handleSubmit}
      onChange={() => {
        if (error) setError(null);
      }}
    >
      <input type="hidden" name="next" value={nextPath} />
      <label htmlFor="username">Usuario</label>
      <input
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="next"
        id="username"
        name="username"
        type="text"
        placeholder="admin"
        maxLength={64}
        required
      />

      <label htmlFor="password">Contraseña</label>
      <PasswordField />

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}
      <p className="login-status" role="status" aria-live="polite">
        {status}
      </p>

      <button className="login-submit" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Verificando acceso…" : "Ingresar al taller"}
      </button>
    </form>
  );
}
