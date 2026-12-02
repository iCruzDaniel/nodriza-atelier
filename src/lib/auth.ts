import "server-only";
import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Host-atelier_session"
    : "atelier_session";
export const CSRF_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Host-atelier_csrf"
    : "atelier_csrf";
export const SESSION_TTL_SECONDS = 12 * 60 * 60;

export function getAuthSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  return secret && Buffer.byteLength(secret, "utf8") >= 32 ? secret : null;
}

export function hasAdminCredentials(): boolean {
  return getAuthSecret() !== null && Boolean(process.env.ADMIN_PASSWORD_HASH);
}

function derivePasswordHash(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      64,
      { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, derivedKey) => {
        if (error) reject(error);
        else resolve(derivedKey);
      }
    );
  });
}

export function isSafeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  try {
    const url = new URL(value, "http://localhost");
    if (url.origin !== "http://localhost" || url.pathname === "/login") return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const encodedHash = process.env.ADMIN_PASSWORD_HASH;
  if (!encodedHash) return false;

  const [algorithm, salt, expectedHash, extra] = encodedHash.split("$");
  if (
    algorithm !== "scrypt" ||
    !salt ||
    !expectedHash ||
    extra !== undefined ||
    Buffer.byteLength(password, "utf8") > 1024 ||
    !/^[A-Za-z0-9_-]+$/.test(salt) ||
    !/^[A-Za-z0-9_-]+$/.test(expectedHash)
  ) {
    return false;
  }

  let saltBuffer: Buffer;
  let expectedBuffer: Buffer;
  try {
    saltBuffer = Buffer.from(salt, "base64url");
    expectedBuffer = Buffer.from(expectedHash, "base64url");
  } catch {
    return false;
  }
  if (saltBuffer.length !== 16 || expectedBuffer.length !== 64) return false;

  const actualHash = await derivePasswordHash(password, saltBuffer);
  return timingSafeEqual(actualHash, expectedBuffer);
}

export function createSessionToken(): string {
  const secret = getAuthSecret();
  if (!secret) throw new Error("AUTH_SECRET must contain at least 32 bytes.");

  const payload = Buffer.from(
    JSON.stringify({
      sub: "admin",
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
      nonce: randomBytes(16).toString("base64url"),
    })
  ).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function createCsrfToken(): string {
  return randomBytes(32).toString("base64url");
}

export function isValidCsrfToken(
  cookieToken: string | undefined,
  requestToken: string | null
): boolean {
  if (!cookieToken || !requestToken) return false;
  const cookieBuffer = Buffer.from(cookieToken);
  const requestBuffer = Buffer.from(requestToken);
  return (
    cookieBuffer.length === requestBuffer.length &&
    timingSafeEqual(cookieBuffer, requestBuffer)
  );
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin") ?? request.headers.get("referer");
  if (!origin) return false;

  const forwardedHost = [
    request.headers.get("x-forwarded-host"),
    request.headers.get("x-original-host"),
  ]
    .filter((value): value is string => Boolean(value))
    .flatMap((value) => value!.split(","))
    .map((value) => value.trim())
    .find(Boolean);
  const host = forwardedHost || request.headers.get("host");
  const forwardedProtocol = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    .trim();

  try {
    const originUrl = new URL(origin);
    if (!["http:", "https:"].includes(originUrl.protocol)) return false;
    const isBrowserSameOrigin =
      request.headers.get("sec-fetch-site") === "same-origin";
    if (!host) {
      return isBrowserSameOrigin;
    }
    const matchesProxyOrigin =
      originUrl.host === host &&
      (!forwardedProtocol ||
        originUrl.protocol === `${forwardedProtocol.replace(/:$/, "")}:`);
    return matchesProxyOrigin || isBrowserSameOrigin;
  } catch {
    return false;
  }
}
