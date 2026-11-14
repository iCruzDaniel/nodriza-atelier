import { NextResponse } from "next/server";
import { getResumenFinanciero } from "@/lib/db";

export async function GET() {
  try {
    const resumen = await getResumenFinanciero();
    return NextResponse.json(resumen);
  } catch (error: any) {
    console.error("Error in GET /api/financiera:", error);
    return NextResponse.json(
      { error: "Error al obtener resumen financiero", details: error.message },
      { status: 500 }
    );
  }
}
