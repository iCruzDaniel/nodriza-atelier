import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Host-atelier_session"
    : "atelier_session";
const CSRF_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Host-atelier_csrf"
    : "atelier_csrf";
const encoder = new TextEncoder();

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const decoded = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(decoded.length));
  for (let index = 0; index < decoded.length; index += 1) {
    bytes[index] = decoded.charCodeAt(index);
  }
  return bytes;
}

async function hasValidSession(token: string | undefined): Promise<boolean> {
  const secret = process.env.AUTH_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32 || !token) {
    return false;
  }

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return false;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const validSignature = await crypto.subtle.verify(
      "HMAC",
      key,
      decodeBase64Url(signature),
      encoder.encode(payload)
    );
    if (!validSignature) return false;

    const claims = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(payload))
    ) as { sub?: unknown; exp?: unknown };
    return (
      claims.sub === "admin" &&
      typeof claims.exp === "number" &&
      claims.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

function isApiRequest(request: NextRequest): boolean {
  return request.nextUrl.pathname.startsWith("/api/");
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    pathname === "/api/auth/login" ||
    pathname === "/api/auth/logout"
  ) {
    return NextResponse.next();
  }

  const session = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = await hasValidSession(session);

  if (pathname === "/login") {
    return isAuthenticated
      ? NextResponse.redirect(new URL("/clientes", request.url))
      : NextResponse.next();
  }

  if (!isAuthenticated) {
    if (isApiRequest(request)) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set(
      "next",
      `${request.nextUrl.pathname}${request.nextUrl.search}`
    );
    return NextResponse.redirect(loginUrl);
  }

  if (
    isApiRequest(request) &&
    !["GET", "HEAD", "OPTIONS"].includes(request.method)
  ) {
    const origin = request.headers.get("origin");
    const csrfCookie = request.cookies.get(CSRF_COOKIE_NAME)?.value;
    const csrfHeader = request.headers.get("x-csrf-token");
    if (
      !origin ||
      origin !== request.nextUrl.origin ||
      request.headers.get("sec-fetch-site") === "cross-site" ||
      !csrfCookie ||
      csrfHeader !== csrfCookie
    ) {
      return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/clientes/:path*",
    "/pedidos/:path*",
    "/calendario/:path*",
    "/financiera/:path*",
    "/api/:path*",
  ],
};
