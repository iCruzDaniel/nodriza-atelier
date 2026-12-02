import { NextResponse } from "next/server";
import {
  DataValidationError,
  getPedidoById,
  getPaymentsForOrder,
  registerOrderPayment,
} from "@/lib/db";
import { getOptionalRequestId } from "@/lib/request-id";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const pedido = await getPedidoById(id);
    if (!pedido) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }
    return NextResponse.json(await getPaymentsForOrder(id));
  } catch (error) {
    console.error("Error in GET /api/pedidos/[id]/abonos:", error);
    return NextResponse.json({ error: "Error al obtener los abonos" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await req.json();
    const paymentId = getOptionalRequestId(body.id);
    if (paymentId === null) {
      return NextResponse.json({ error: "El identificador del abono no es válido." }, { status: 400 });
    }
    const amount = Number(body.monto);
    const date = String(body.fecha || new Date().toISOString().slice(0, 10));
    if (!Number.isFinite(amount) || amount <= 0 || !isDateOnly(date)) {
      return NextResponse.json(
        { error: "Indica un importe mayor que cero y una fecha válida." },
        { status: 400 }
      );
    }

    const pedido = await registerOrderPayment(id, {
      id: paymentId,
      monto: amount,
      fecha: date,
      concepto: typeof body.concepto === "string" ? body.concepto : undefined,
    });
    if (!pedido) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }
    return NextResponse.json(pedido, { status: 201 });
  } catch (error) {
    if (error instanceof DataValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Error in POST /api/pedidos/[id]/abonos:", error);
    return NextResponse.json({ error: "Error al registrar el abono" }, { status: 500 });
  }
}

function isDateOnly(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00`)) &&
    new Date(`${value}T00:00:00`).toISOString().slice(0, 10) === value;
}
