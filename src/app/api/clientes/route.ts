import { NextResponse } from "next/server";
import { getClientes, createCliente } from "@/lib/db";
import { getOptionalRequestId } from "@/lib/request-id";

export async function GET() {
  try {
    const clientes = await getClientes();
    return NextResponse.json(clientes);
  } catch (error: any) {
    console.error("Error in GET /api/clientes:", error);
    return NextResponse.json(
      { error: "Error al obtener clientes", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.nombre || !body.telefono) {
      return NextResponse.json(
        { error: "El nombre y el teléfono son obligatorios" },
        { status: 400 }
      );
    }
    const id = getOptionalRequestId(body.id);
    if (id === null) {
      return NextResponse.json({ error: "El identificador no es válido." }, { status: 400 });
    }
    const nuevo = await createCliente({ ...body, id });
    return NextResponse.json(nuevo, { status: 201 });
  } catch (error: any) {
    console.error("Error in POST /api/clientes:", error);
    return NextResponse.json(
      { error: "Error al crear cliente", details: error.message },
      { status: 500 }
    );
  }
}
