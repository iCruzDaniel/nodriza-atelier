"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function PasswordField() {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="login-password-field">
      <input
        autoComplete="current-password"
        id="password"
        name="password"
        type={isVisible ? "text" : "password"}
        maxLength={1024}
        required
      />
      <button
        className="login-password-toggle"
        type="button"
        aria-label={isVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
        aria-pressed={isVisible}
        onClick={() => setIsVisible((visible) => !visible)}
      >
        {isVisible ? (
          <EyeOff className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Eye className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
