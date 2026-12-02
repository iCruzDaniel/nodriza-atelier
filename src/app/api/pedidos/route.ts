import { NextResponse } from "next/server";
import { DataValidationError, getPedidos, createPedido } from "@/lib/db";
import { getOptionalRequestId } from "@/lib/request-id";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const clienteId = searchParams.get("cliente_id") || undefined;
    const pedidos = await getPedidos(clienteId);
    return NextResponse.json(pedidos);
  } catch (error: any) {
    console.error("Error in GET /api/pedidos:", error);
    return NextResponse.json(
      { error: "Error al obtener pedidos", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.cliente_id || !body.titulo || !body.descripcion || !body.fecha_entrega) {
      return NextResponse.json(
        { error: "Cliente, título, descripción y fecha de entrega son obligatorios" },
        { status: 400 }
      );
    }
    const id = getOptionalRequestId(body.id);
    if (id === null) {
      return NextResponse.json({ error: "El identificador no es válido." }, { status: 400 });
    }
    const precioTotal = Number(body.precio_total) || 0;
    const anticipo = Number(body.anticipo) || 0;
    if (
      !Number.isFinite(precioTotal) ||
      !Number.isFinite(anticipo) ||
      precioTotal < 0 ||
      anticipo < 0 ||
      anticipo > precioTotal
    ) {
      return NextResponse.json(
        { error: "El precio y el abono deben ser válidos; el abono no puede superar el precio total." },
        { status: 400 }
      );
    }
    const nuevo = await createPedido({ ...body, id });
    return NextResponse.json(nuevo, { status: 201 });
  } catch (error: any) {
    if (error instanceof DataValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Error in POST /api/pedidos:", error);
    return NextResponse.json(
      { error: "Error al crear pedido", details: error.message },
      { status: 500 }
    );
  }
}
