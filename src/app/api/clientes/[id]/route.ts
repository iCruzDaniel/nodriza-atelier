import { NextResponse } from "next/server";
import { getClienteById, updateCliente, deleteCliente, getPedidos } from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cliente = await getClienteById(id);
    if (!cliente) {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }
    const pedidos = await getPedidos(id);
    return NextResponse.json({ ...cliente, pedidos });
  } catch (error: any) {
    console.error("Error in GET /api/clientes/[id]:", error);
    return NextResponse.json(
      { error: "Error al obtener cliente", details: error.message },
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
    const actualizado = await updateCliente(id, body);
    if (!actualizado) {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }
    return NextResponse.json(actualizado);
  } catch (error: any) {
    console.error("Error in PUT /api/clientes/[id]:", error);
    return NextResponse.json(
      { error: "Error al actualizar cliente", details: error.message },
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
    const ok = await deleteCliente(id);
    if (!ok) {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Cliente eliminado correctamente" });
  } catch (error: any) {
    console.error("Error in DELETE /api/clientes/[id]:", error);
    return NextResponse.json(
      { error: "Error al eliminar cliente", details: error.message },
      { status: 500 }
    );
  }
}
