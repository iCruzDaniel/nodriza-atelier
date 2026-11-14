import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  createCsrfToken,
  hasAdminCredentials,
  isSafeReturnPath,
  isSameOriginRequest,
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifyAdminPassword,
} from "@/lib/auth";

function redirectToPath(path: string) {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: path },
  });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return redirectToPath("/login?error=origin");
  }

  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/x-www-form-urlencoded")
  ) {
    return NextResponse.json(
      { error: "Formato de inicio de sesión no válido" },
      { status: 415 }
    );
  }

  if (!hasAdminCredentials()) {
    return redirectToPath("/login?error=setup");
  }

  const formData = await request.formData();
  const username = formData.get("username");
  const password = formData.get("password");
  const formNext = formData.get("next");
  const nextPath = isSafeReturnPath(typeof formNext === "string" ? formNext : null);

  const validPassword =
    typeof password === "string" && (await verifyAdminPassword(password));
  if (username !== "admin" || !validPassword) {
    const loginUrl = new URLSearchParams({ error: "invalid" });
    if (nextPath !== "/") loginUrl.set("next", nextPath);
    return redirectToPath(`/login?${loginUrl.toString()}`);
  }

  const response = redirectToPath(nextPath);
  response.cookies.set(SESSION_COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  response.cookies.set(CSRF_COOKIE_NAME, createCsrfToken(), {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}
