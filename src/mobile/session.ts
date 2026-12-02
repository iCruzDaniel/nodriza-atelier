import { SecureStorage } from "@aparajita/capacitor-secure-storage";

const SESSION_KEY = "admin-session-token";
let sessionToken: string | null = null;

export async function restoreSession(): Promise<string | null> {
  const stored = await SecureStorage.get(SESSION_KEY);
  sessionToken = typeof stored === "string" ? stored : null;
  return sessionToken;
}

export async function saveSession(token: string): Promise<void> {
  await SecureStorage.set(SESSION_KEY, token);
  sessionToken = token;
  window.dispatchEvent(new Event("mobile:auth-changed"));
}

export async function clearSession(): Promise<void> {
  await SecureStorage.remove(SESSION_KEY);
  sessionToken = null;
  window.dispatchEvent(new Event("mobile:auth-changed"));
}

export function getSessionToken(): string | null {
  return sessionToken;
}
