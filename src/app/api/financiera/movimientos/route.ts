import { NextResponse } from "next/server";
import { createEgreso, getMovimientosFinancieros } from "@/lib/db";
import { CategoriaEgreso } from "@/lib/types";
import { getOptionalRequestId } from "@/lib/request-id";

const expenseCategories = new Set<CategoriaEgreso>([
  "mantenimiento",
  "trabajo_externo",
  "telas",
  "nomina",
  "otro",
]);

export async function GET() {
  try {
    return NextResponse.json(await getMovimientosFinancieros());
  } catch (error) {
    console.error("Error in GET /api/financiera/movimientos:", error);
    return NextResponse.json({ error: "Error al obtener los movimientos" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = getOptionalRequestId(body.id);
    if (id === null) {
      return NextResponse.json({ error: "El identificador no es válido." }, { status: 400 });
    }
    const monto = Number(body.monto);
    const categoria = body.categoria as CategoriaEgreso;
    const concepto = typeof body.concepto === "string" ? body.concepto.trim() : "";
    const fecha = String(body.fecha || "");
    if (
      !expenseCategories.has(categoria) ||
      !concepto ||
      concepto.length > 200 ||
      !Number.isFinite(monto) ||
      monto <= 0 ||
      !isDateOnly(fecha)
    ) {
      return NextResponse.json(
        { error: "Revisa la categoría, el concepto, el importe y la fecha del egreso." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      await createEgreso({ id, categoria, concepto, monto, fecha }),
      { status: 201 }
    );
  } catch (error) {
    console.error("Error in POST /api/financiera/movimientos:", error);
    return NextResponse.json({ error: "Error al registrar el egreso" }, { status: 500 });
  }
}

function isDateOnly(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00`)) &&
    new Date(`${value}T00:00:00`).toISOString().slice(0, 10) === value;
}
