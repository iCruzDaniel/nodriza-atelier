"use client";

import { useState, type ChangeEventHandler } from "react";
import { Eye, EyeOff } from "lucide-react";

export function PasswordField({
  id = "password",
  value,
  onChange,
}: {
  id?: string;
  value?: string;
  onChange?: ChangeEventHandler<HTMLInputElement>;
}) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="login-password-field">
      <input
        autoComplete="current-password"
        id={id}
        name="password"
        type={isVisible ? "text" : "password"}
        value={value}
        onChange={onChange}
        maxLength={1024}
        enterKeyHint="done"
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
