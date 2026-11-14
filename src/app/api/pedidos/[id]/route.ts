import { NextResponse } from "next/server";
import {
  DataValidationError,
  getPedidoById,
  updatePedido,
  deletePedido,
} from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const pedido = await getPedidoById(id);
    if (!pedido) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }
    return NextResponse.json(pedido);
  } catch (error: any) {
    console.error("Error in GET /api/pedidos/[id]:", error);
    return NextResponse.json(
      { error: "Error al obtener pedido", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const actualizado = await updatePedido(id, body);
    if (!actualizado) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }
    return NextResponse.json(actualizado);
  } catch (error: any) {
    if (error instanceof DataValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Error in PUT /api/pedidos/[id]:", error);
    return NextResponse.json(
      { error: "Error al actualizar pedido", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const ok = await deletePedido(id);
    if (!ok) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Pedido eliminado correctamente" });
  } catch (error: any) {
    console.error("Error in DELETE /api/pedidos/[id]:", error);
    return NextResponse.json(
      { error: "Error al eliminar pedido", details: error.message },
      { status: 500 }
    );
  }
}
