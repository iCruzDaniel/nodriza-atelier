import { NextResponse } from "next/server";
import {
  createSessionToken,
  hasAdminCredentials,
  verifyAdminPassword,
} from "@/lib/auth";

function isAllowedMobileOrigin(origin: string | null): boolean {
  if (!origin) return false;
  const allowedOrigins = (process.env.MOBILE_APP_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return allowedOrigins.includes(origin);
}

export async function POST(request: Request) {
  if (!isAllowedMobileOrigin(request.headers.get("origin"))) {
    return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });
  }
  if (!hasAdminCredentials()) {
    return NextResponse.json(
      { error: "El acceso de administración no está configurado." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("username" in body) ||
    !("password" in body) ||
    typeof body.username !== "string" ||
    typeof body.password !== "string" ||
    body.username !== "admin" ||
    body.password.length > 1024 ||
    !(await verifyAdminPassword(body.password))
  ) {
    return NextResponse.json(
      { error: "Usuario o contraseña incorrectos." },
      { status: 401 }
    );
  }

  return NextResponse.json(
    { token: createSessionToken() },
    { headers: { "Cache-Control": "no-store" } }
  );
}
