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

function getAllowedMobileOrigin(request: NextRequest): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const allowedOrigins = (process.env.MOBILE_APP_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return allowedOrigins.includes(origin) ? origin : null;
}

function addMobileCorsHeaders(
  response: NextResponse,
  origin: string | null
): NextResponse {
  if (!origin) return response;
  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Authorization, Content-Type, X-CSRF-Token"
  );
  response.headers.set("Access-Control-Max-Age", "600");
  response.headers.append("Vary", "Origin");
  return response;
}

export async function middleware(request: NextRequest) {
  const mobileOrigin = isApiRequest(request)
    ? getAllowedMobileOrigin(request)
    : null;

  if (isApiRequest(request) && request.method === "OPTIONS") {
    if (!mobileOrigin) {
      return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });
    }
    return addMobileCorsHeaders(new NextResponse(null, { status: 204 }), mobileOrigin);
  }

  const response = await authorizeRequest(request, mobileOrigin);
  return addMobileCorsHeaders(response, mobileOrigin);
}

async function authorizeRequest(
  request: NextRequest,
  mobileOrigin: string | null
): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  if (
    pathname === "/api/auth/login" ||
    pathname === "/api/auth/mobile" ||
    pathname === "/api/auth/logout"
  ) {
    return NextResponse.next();
  }

  const session = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authorization = request.headers.get("authorization");
  const bearerToken = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
  const mobileAuthenticated =
    Boolean(mobileOrigin && bearerToken) &&
    (await hasValidSession(bearerToken));
  const isAuthenticated =
    (await hasValidSession(session)) || mobileAuthenticated;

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
    !mobileAuthenticated &&
    !["GET", "HEAD", "OPTIONS"].includes(request.method)
  ) {
    const origin = request.headers.get("origin");
    const csrfCookie = request.cookies.get(CSRF_COOKIE_NAME)?.value;
    const csrfHeader = request.headers.get("x-csrf-token");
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
    let isSameOrigin = false;
    if (origin && host) {
      try {
        const originUrl = new URL(origin);
        isSameOrigin =
          ["http:", "https:"].includes(originUrl.protocol) &&
          ((originUrl.host === host &&
            (!forwardedProtocol ||
              originUrl.protocol ===
                `${forwardedProtocol.replace(/:$/, "")}:`)) ||
            request.headers.get("sec-fetch-site") === "same-origin");
      } catch {
        isSameOrigin = false;
      }
    }
    if (
      !isSameOrigin ||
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
