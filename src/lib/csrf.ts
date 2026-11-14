export function getCsrfToken(): string {
  const cookieName =
    process.env.NODE_ENV === "production"
      ? "__Host-atelier_csrf"
      : "atelier_csrf";
  const prefix = `${cookieName}=`;
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(prefix));
  const token = cookie?.slice(prefix.length);

  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    throw new Error(
      "No se encontró el token de seguridad de la sesión. Actualiza la página e inténtalo de nuevo."
    );
  }
  return token;
}
