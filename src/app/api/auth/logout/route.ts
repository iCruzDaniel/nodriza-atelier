import { NextRequest, NextResponse } from "next/server";
import {
  CSRF_COOKIE_NAME,
  isSameOriginRequest,
  isValidCsrfToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (
    !isSameOriginRequest(request) ||
    !isValidCsrfToken(
      request.cookies.get(CSRF_COOKIE_NAME)?.value,
      request.headers.get("x-csrf-token")
    )
  ) {
    return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });
  }

  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: "/login" },
  });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(CSRF_COOKIE_NAME, "", {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
