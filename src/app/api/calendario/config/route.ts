import { NextResponse } from "next/server";
import { getConfiguracionAvisos, updateConfiguracionAvisos } from "@/lib/db";

const allowedLeadTimes = new Set([0, 1, 2, 3, 7, 14]);

export async function GET() {
  try {
    return NextResponse.json(await getConfiguracionAvisos());
  } catch (error) {
    console.error("Error in GET /api/calendario/config:", error);
    return NextResponse.json({ error: "Error al obtener la configuración de avisos" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const daysBefore = Number(body.daysBefore);
    if (typeof body.enabled !== "boolean" || !allowedLeadTimes.has(daysBefore)) {
      return NextResponse.json({ error: "La configuración de avisos no es válida." }, { status: 400 });
    }
    return NextResponse.json(await updateConfiguracionAvisos({
      enabled: body.enabled,
      daysBefore,
    }));
  } catch (error) {
    console.error("Error in PUT /api/calendario/config:", error);
    return NextResponse.json({ error: "Error al guardar la configuración de avisos" }, { status: 500 });
  }
}
