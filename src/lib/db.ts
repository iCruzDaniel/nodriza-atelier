import { createClient, type Client } from "@libsql/client";
import {
  CategoriaEgreso,
  Cliente,
  ConfiguracionAvisos,
  Medidas,
  MovimientoFinanciero,
  Pedido,
  ResumenFinanciero,
} from "./types";
import fs from "fs";
import path from "path";

let clientInstance: Client | null = null;
let isInitialized = false;

export class DataValidationError extends Error {}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getDb(): Client {
  if (!clientInstance) {
    const url = process.env.TURSO_DATABASE_URL || "file:./data/atelier.db";
    const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

    // Ensure data directory exists if using local file
    if (url.startsWith("file:")) {
      const dbPath = url.replace("file:", "");
      const dir = path.dirname(path.resolve(dbPath));
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }

    clientInstance = createClient({
      url,
      authToken,
    });
  }
  return clientInstance;
}

export async function initDb(): Promise<void> {
  if (isInitialized) return;
  const db = getDb();

  // Create tables
  await db.execute(`
    CREATE TABLE IF NOT EXISTS clientes (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      telefono TEXT NOT NULL,
      email TEXT,
      direccion TEXT,
      notas TEXT,
      medidas_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id TEXT PRIMARY KEY,
      cliente_id TEXT NOT NULL,
      titulo TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      estado TEXT NOT NULL DEFAULT 'pendiente',
      precio_total REAL NOT NULL DEFAULT 0,
      anticipo REAL NOT NULL DEFAULT 0,
      saldo_pendiente REAL NOT NULL DEFAULT 0,
      fecha_pedido TEXT NOT NULL,
      fecha_entrega TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS movimientos_financieros (
      id TEXT PRIMARY KEY,
      tipo TEXT NOT NULL CHECK (tipo IN ('ingreso', 'egreso')),
      categoria TEXT NOT NULL,
      concepto TEXT NOT NULL,
      monto REAL NOT NULL CHECK (monto > 0),
      fecha TEXT NOT NULL,
      pedido_id TEXT,
      pedido_titulo TEXT,
      created_at TEXT NOT NULL
    )
  `);
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_movimientos_fecha
    ON movimientos_financieros (fecha DESC, created_at DESC)
  `);
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_movimientos_pedido
    ON movimientos_financieros (pedido_id)
  `);
  await db.execute(`
    CREATE TABLE IF NOT EXISTS configuracion_app (
      clave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    )
  `);
  await db.execute({
    sql: `INSERT OR IGNORE INTO configuracion_app (clave, valor) VALUES ('avisos_entrega', ?)`,
    args: [JSON.stringify({ enabled: true, daysBefore: 1 })],
  });

  // Check if we need to seed
  const countRes = await db.execute("SELECT COUNT(*) as total FROM clientes");
  const total = Number(countRes.rows[0].total ?? 0);

  if (total === 0) {
    await seedInitialData(db);
  }

  await db.execute(`
    INSERT INTO movimientos_financieros
      (id, tipo, categoria, concepto, monto, fecha, pedido_id, pedido_titulo, created_at)
    SELECT
      'abono_historico_' || p.id,
      'ingreso',
      'abono_pedido',
      'Anticipo inicial (histórico): ' || p.titulo,
      p.anticipo,
      p.fecha_pedido,
      p.id,
      p.titulo,
      p.created_at
    FROM pedidos p
    WHERE p.anticipo > 0
      AND NOT EXISTS (
        SELECT 1 FROM movimientos_financieros m
        WHERE m.pedido_id = p.id AND m.categoria = 'abono_pedido'
      )
  `);

  isInitialized = true;
}

async function seedInitialData(db: Client) {
  const seedClientes = [
    {
      id: "cli_1",
      nombre: "Valentina Morales",
      telefono: "+34 622 145 890",
      email: "valentina.morales@example.com",
      direccion: "Calle Mayor 14, 2ºA, Madrid",
      notas: "Preferencia por sedas naturales y cortes ceñidos en cintura. Piel sensible a sintéticos.",
      medidas: {
        busto: 92,
        cintura: 68,
        cadera: 96,
        hombros: 39,
        largo_talle: 42,
        largo_manga: 58,
        largo_prenda: 110,
        cuello: 34,
        tiro: 26,
        notas_medidas: "Postura erguida, hombro izquierdo 1cm más bajo. Caída fluida recomendada.",
      },
      created_at: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "cli_2",
      nombre: "Carlos Mendoza",
      telefono: "+34 655 890 123",
      email: "carlos.mendoza@atelier.com",
      direccion: "Av. Diagonal 405, Barcelona",
      notas: "Sastrería masculina a medida. Gusto por lana fría y solapas clásicas.",
      medidas: {
        busto: 104,
        cintura: 88,
        cadera: 102,
        hombros: 46,
        largo_talle: 48,
        largo_manga: 64,
        largo_prenda: 104,
        cuello: 41,
        tiro: 28,
        notas_medidas: "Espalda ancha de complexión atlética. Ajustar caída de sisa.",
      },
      created_at: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "cli_3",
      nombre: "Lucía Fernández",
      telefono: "+34 678 234 567",
      email: "lucia.fernandez@correo.es",
      direccion: "Paseo de la Castellana 88, Madrid",
      notas: "Colección cápsula de lino. Muy puntual en las pruebas de confección.",
      medidas: {
        busto: 88,
        cintura: 64,
        cadera: 92,
        hombros: 38,
        largo_talle: 40,
        largo_manga: 56,
        largo_prenda: 85,
        cuello: 33,
        tiro: 25,
        notas_medidas: "Talle corto. Cintura marcada y falda con vuelo evasé.",
      },
      created_at: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "cli_4",
      nombre: "Sofía Alarcón",
      telefono: "+34 633 987 654",
      email: "sofia.alarcon@design.org",
      direccion: "Calle Ruzafa 12, Valencia",
      notas: "Vestidos de novia e invitada. Trabajar con forros de satén mate.",
      medidas: {
        busto: 95,
        cintura: 72,
        cadera: 100,
        hombros: 40,
        largo_talle: 43,
        largo_manga: 60,
        largo_prenda: 145,
        cuello: 35,
        tiro: 27,
        notas_medidas: "Traer tacones de 8cm a las pruebas para el cálculo exacto del dobladillo.",
      },
      created_at: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString(),
    },
  ];

  for (const c of seedClientes) {
    await db.execute({
      sql: `INSERT INTO clientes (id, nombre, telefono, email, direccion, notas, medidas_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        c.id,
        c.nombre,
        c.telefono,
        c.email,
        c.direccion,
        c.notas,
        JSON.stringify(c.medidas),
        c.created_at,
      ],
    });
  }

  const seedPedidos = [
    {
      id: "ped_1",
      cliente_id: "cli_1",
      titulo: "Vestido de gala en tafetán esmeralda",
      descripcion: "Vestido largo con escote corazón, cuerpo drapeado artesanalmente y falda con abertura lateral. Cierre invisible posterior y forro de charmeuse.",
      estado: "en_confeccion",
      precio_total: 420.0,
      anticipo: 250.0,
      saldo_pendiente: 170.0,
      fecha_pedido: new Date(Date.now() - 12 * 24 * 3600 * 1000).toISOString().split("T")[0],
      fecha_entrega: new Date(Date.now() + 8 * 24 * 3600 * 1000).toISOString().split("T")[0],
      created_at: new Date(Date.now() - 12 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "ped_2",
      cliente_id: "cli_2",
      titulo: "Traje sastre 2 piezas en lana fría azul marino",
      descripcion: "Chaqueta entallada con solapa de muesca clásica, ojales practicados a mano y forro personalizado en seda estampada. Pantalón sin pinzas con vuelta de 4cm.",
      estado: "prueba",
      precio_total: 580.0,
      anticipo: 300.0,
      saldo_pendiente: 280.0,
      fecha_pedido: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString().split("T")[0],
      fecha_entrega: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().split("T")[0],
      created_at: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "ped_3",
      cliente_id: "cli_3",
      titulo: "Conjunto chaleco y pantalón palazzo de lino",
      descripcion: "Chaleco sastre con 4 botones de nácar y forro de algodón ligero. Pantalón palazzo tiro alto con bolsillos franceses y elástico posterior oculto.",
      estado: "pendiente",
      precio_total: 240.0,
      anticipo: 100.0,
      saldo_pendiente: 140.0,
      fecha_pedido: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString().split("T")[0],
      fecha_entrega: new Date(Date.now() + 15 * 24 * 3600 * 1000).toISOString().split("T")[0],
      created_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "ped_4",
      cliente_id: "cli_4",
      titulo: "Vestido de novia corte imperio en crepé de seda",
      descripcion: "Confección a medida con mangas francesas de tul bordado a mano, cola desmontable de 1.20m y botones forrados artesanales a lo largo de la espalda.",
      estado: "prueba",
      precio_total: 1250.0,
      anticipo: 650.0,
      saldo_pendiente: 600.0,
      fecha_pedido: new Date(Date.now() - 25 * 24 * 3600 * 1000).toISOString().split("T")[0],
      fecha_entrega: new Date(Date.now() + 20 * 24 * 3600 * 1000).toISOString().split("T")[0],
      created_at: new Date(Date.now() - 25 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "ped_5",
      cliente_id: "cli_1",
      titulo: "Arreglo y entalle de blazer de terciopelo",
      descripcion: "Subir mangas desde la copa conservando botones originales. Ajustar talle trasero 3cm para eliminar bolsa en espalda.",
      estado: "terminado",
      precio_total: 75.0,
      anticipo: 75.0,
      saldo_pendiente: 0.0,
      fecha_pedido: new Date(Date.now() - 18 * 24 * 3600 * 1000).toISOString().split("T")[0],
      fecha_entrega: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().split("T")[0],
      created_at: new Date(Date.now() - 18 * 24 * 3600 * 1000).toISOString(),
    },
  ];

  for (const p of seedPedidos) {
    await db.execute({
      sql: `INSERT INTO pedidos (id, cliente_id, titulo, descripcion, estado, precio_total, anticipo, saldo_pendiente, fecha_pedido, fecha_entrega, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        p.id,
        p.cliente_id,
        p.titulo,
        p.descripcion,
        p.estado,
        p.precio_total,
        p.anticipo,
        p.saldo_pendiente,
        p.fecha_pedido,
        p.fecha_entrega,
        p.created_at,
      ],
    });
  }
}

// CLIENTES QUERIES
export async function getClientes(): Promise<Cliente[]> {
  await initDb();
  const db = getDb();
  const res = await db.execute(`
    SELECT 
      c.*,
      COUNT(p.id) as total_pedidos,
      SUM(CASE WHEN p.estado NOT IN ('entregado', 'cancelado') THEN 1 ELSE 0 END) as pedidos_activos
    FROM clientes c
    LEFT JOIN pedidos p ON c.id = p.cliente_id
    GROUP BY c.id
    ORDER BY c.nombre ASC
  `);

  return res.rows.map((row) => {
    let medidas: Medidas = {};
    try {
      medidas = JSON.parse(String(row.medidas_json || "{}"));
    } catch {
      medidas = {};
    }

    return {
      id: String(row.id),
      nombre: String(row.nombre),
      telefono: String(row.telefono),
      email: row.email ? String(row.email) : null,
      direccion: row.direccion ? String(row.direccion) : null,
      notas: row.notas ? String(row.notas) : null,
      medidas,
      created_at: String(row.created_at),
      total_pedidos: Number(row.total_pedidos || 0),
      pedidos_activos: Number(row.pedidos_activos || 0),
    };
  });
}

export async function getClienteById(id: string): Promise<Cliente | null> {
  await initDb();
  const db = getDb();
  const res = await db.execute({
    sql: `SELECT * FROM clientes WHERE id = ?`,
    args: [id],
  });

  if (res.rows.length === 0) return null;
  const row = res.rows[0];
  let medidas: Medidas = {};
  try {
    medidas = JSON.parse(String(row.medidas_json || "{}"));
  } catch {
    medidas = {};
  }

  return {
    id: String(row.id),
    nombre: String(row.nombre),
    telefono: String(row.telefono),
    email: row.email ? String(row.email) : null,
    direccion: row.direccion ? String(row.direccion) : null,
    notas: row.notas ? String(row.notas) : null,
    medidas,
    created_at: String(row.created_at),
  };
}

export async function createCliente(data: {
  id?: string;
  nombre: string;
  telefono: string;
  email?: string;
  direccion?: string;
  notas?: string;
  medidas?: Medidas;
}): Promise<Cliente> {
  await initDb();
  const db = getDb();
  const id =
    data.id || `cli_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const created_at = new Date().toISOString();
  const medidas_json = JSON.stringify(data.medidas || {});

  await db.execute({
    sql: `INSERT OR IGNORE INTO clientes (id, nombre, telefono, email, direccion, notas, medidas_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      data.nombre,
      data.telefono,
      data.email || null,
      data.direccion || null,
      data.notas || null,
      medidas_json,
      created_at,
    ],
  });

  const saved = await getClienteById(id);
  if (saved) return saved;
  return {
    id,
    nombre: data.nombre,
    telefono: data.telefono,
    email: data.email || null,
    direccion: data.direccion || null,
    notas: data.notas || null,
    medidas: data.medidas || {},
    created_at,
    total_pedidos: 0,
    pedidos_activos: 0,
  };
}

export async function updateCliente(
  id: string,
  data: {
    nombre?: string;
    telefono?: string;
    email?: string;
    direccion?: string;
    notas?: string;
    medidas?: Medidas;
  }
): Promise<Cliente | null> {
  await initDb();
  const db = getDb();
  const current = await getClienteById(id);
  if (!current) return null;

  const updatedNombre = data.nombre ?? current.nombre;
  const updatedTelefono = data.telefono ?? current.telefono;
  const updatedEmail = data.email !== undefined ? data.email : current.email;
  const updatedDireccion = data.direccion !== undefined ? data.direccion : current.direccion;
  const updatedNotas = data.notas !== undefined ? data.notas : current.notas;
  const updatedMedidas = data.medidas ? { ...current.medidas, ...data.medidas } : current.medidas;

  await db.execute({
    sql: `UPDATE clientes 
          SET nombre = ?, telefono = ?, email = ?, direccion = ?, notas = ?, medidas_json = ?
          WHERE id = ?`,
    args: [
      updatedNombre,
      updatedTelefono,
      updatedEmail || null,
      updatedDireccion || null,
      updatedNotas || null,
      JSON.stringify(updatedMedidas),
      id,
    ],
  });

  return {
    id,
    nombre: updatedNombre,
    telefono: updatedTelefono,
    email: updatedEmail,
    direccion: updatedDireccion,
    notas: updatedNotas,
    medidas: updatedMedidas,
    created_at: current.created_at,
  };
}

export async function deleteCliente(id: string): Promise<boolean> {
  await initDb();
  const db = getDb();
  const res = await db.execute({
    sql: `DELETE FROM clientes WHERE id = ?`,
    args: [id],
  });
  return res.rowsAffected > 0;
}

// PEDIDOS QUERIES
export async function getPedidos(clienteId?: string): Promise<Pedido[]> {
  await initDb();
  const db = getDb();
  let sql = `
    SELECT 
      p.*,
      c.nombre as cliente_nombre,
      c.telefono as cliente_telefono,
      COALESCE(SUM(m.monto), p.anticipo) as total_abonado
    FROM pedidos p
    JOIN clientes c ON p.cliente_id = c.id
    LEFT JOIN movimientos_financieros m
      ON m.pedido_id = p.id AND m.categoria = 'abono_pedido'
  `;
  const args: any[] = [];

  if (clienteId) {
    sql += ` WHERE p.cliente_id = ? `;
    args.push(clienteId);
  }

  sql += ` GROUP BY p.id ORDER BY p.fecha_entrega ASC, p.created_at DESC `;

  const res = await db.execute({ sql, args });

  return res.rows.map((row) => ({
    id: String(row.id),
    cliente_id: String(row.cliente_id),
    cliente_nombre: String(row.cliente_nombre),
    cliente_telefono: String(row.cliente_telefono),
    titulo: String(row.titulo),
    descripcion: String(row.descripcion),
    estado: String(row.estado) as any,
    precio_total: Number(row.precio_total),
    anticipo: roundMoney(Number(row.total_abonado)),
    saldo_pendiente: roundMoney(
      Math.max(0, Number(row.precio_total) - Number(row.total_abonado))
    ),
    fecha_pedido: String(row.fecha_pedido),
    fecha_entrega: String(row.fecha_entrega),
    created_at: String(row.created_at),
  }));
}

export async function getPedidoById(id: string): Promise<Pedido | null> {
  await initDb();
  const db = getDb();
  const res = await db.execute({
    sql: `
      SELECT
        p.*,
        c.nombre as cliente_nombre,
        c.telefono as cliente_telefono,
        COALESCE(SUM(m.monto), p.anticipo) as total_abonado
      FROM pedidos p
      JOIN clientes c ON p.cliente_id = c.id
      LEFT JOIN movimientos_financieros m
        ON m.pedido_id = p.id AND m.categoria = 'abono_pedido'
      WHERE p.id = ?
      GROUP BY p.id
    `,
    args: [id],
  });

  if (res.rows.length === 0) return null;
  const row = res.rows[0];

  return {
    id: String(row.id),
    cliente_id: String(row.cliente_id),
    cliente_nombre: String(row.cliente_nombre),
    cliente_telefono: String(row.cliente_telefono),
    titulo: String(row.titulo),
    descripcion: String(row.descripcion),
    estado: String(row.estado) as any,
    precio_total: Number(row.precio_total),
    anticipo: roundMoney(Number(row.total_abonado)),
    saldo_pendiente: roundMoney(
      Math.max(0, Number(row.precio_total) - Number(row.total_abonado))
    ),
    fecha_pedido: String(row.fecha_pedido),
    fecha_entrega: String(row.fecha_entrega),
    created_at: String(row.created_at),
  };
}

export async function createPedido(data: {
  id?: string;
  cliente_id: string;
  titulo: string;
  descripcion: string;
  estado?: string;
  precio_total: number;
  anticipo: number;
  fecha_pedido?: string;
  fecha_entrega: string;
}): Promise<Pedido> {
  await initDb();
  const db = getDb();
  const id =
    data.id || `ped_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const created_at = new Date().toISOString();
  const fecha_pedido = data.fecha_pedido || new Date().toISOString().split("T")[0];
  const estado = data.estado || "pendiente";
  const precio_total = roundMoney(Number(data.precio_total) || 0);
  const anticipo = roundMoney(Number(data.anticipo) || 0);
  if (
    !Number.isFinite(precio_total) ||
    !Number.isFinite(anticipo) ||
    precio_total < 0 ||
    anticipo < 0 ||
    anticipo > precio_total
  ) {
    throw new DataValidationError(
      "El abono debe ser válido y no puede superar el precio total."
    );
  }
  const saldo_pendiente = roundMoney(Math.max(0, precio_total - anticipo));

  const transaction = await db.transaction("write");
  try {
    const orderResult = await transaction.execute({
      sql: `INSERT OR IGNORE INTO pedidos (id, cliente_id, titulo, descripcion, estado, precio_total, anticipo, saldo_pendiente, fecha_pedido, fecha_entrega, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        data.cliente_id,
        data.titulo,
        data.descripcion,
        estado,
        precio_total,
        anticipo,
        saldo_pendiente,
        fecha_pedido,
        data.fecha_entrega,
        created_at,
      ],
    });
    if (orderResult.rowsAffected === 0) {
      await transaction.commit();
      const existing = await getPedidoById(id);
      if (!existing) throw new Error("No se pudo recuperar el pedido existente.");
      return existing;
    }
    if (orderResult.rowsAffected > 0 && anticipo > 0) {
      await transaction.execute({
        sql: `INSERT INTO movimientos_financieros
          (id, tipo, categoria, concepto, monto, fecha, pedido_id, pedido_titulo, created_at)
          VALUES (?, 'ingreso', 'abono_pedido', ?, ?, ?, ?, ?, ?)`,
        args: [
          `abono_inicial_${id}`,
          `Anticipo inicial: ${data.titulo}`,
          anticipo,
          fecha_pedido,
          id,
          data.titulo,
          created_at,
        ],
      });
    }
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }

  const cliente = await getClienteById(data.cliente_id);

  return {
    id,
    cliente_id: data.cliente_id,
    cliente_nombre: cliente?.nombre || "Cliente",
    cliente_telefono: cliente?.telefono || "",
    titulo: data.titulo,
    descripcion: data.descripcion,
    estado: estado as any,
    precio_total,
    anticipo,
    saldo_pendiente,
    fecha_pedido,
    fecha_entrega: data.fecha_entrega,
    created_at,
  };
}

export async function updatePedido(
  id: string,
  data: Partial<Pedido>
): Promise<Pedido | null> {
  await initDb();
  const db = getDb();
  const current = await getPedidoById(id);
  if (!current) return null;

  const titulo = data.titulo ?? current.titulo;
  const descripcion = data.descripcion ?? current.descripcion;
  const estado = data.estado ?? current.estado;
  const cliente_id = data.cliente_id ?? current.cliente_id;
  const precio_total = data.precio_total !== undefined
    ? roundMoney(Number(data.precio_total))
    : current.precio_total;
  const anticipo = current.anticipo;
  if (!Number.isFinite(precio_total) || precio_total < anticipo) {
    throw new DataValidationError(
      "El precio total no puede ser menor a los abonos ya registrados."
    );
  }
  const saldo_pendiente = roundMoney(Math.max(0, precio_total - anticipo));
  const fecha_pedido = data.fecha_pedido ?? current.fecha_pedido;
  const fecha_entrega = data.fecha_entrega ?? current.fecha_entrega;

  await db.execute({
    sql: `UPDATE pedidos 
          SET cliente_id = ?, titulo = ?, descripcion = ?, estado = ?, precio_total = ?, anticipo = ?, saldo_pendiente = ?, fecha_pedido = ?, fecha_entrega = ?
          WHERE id = ?`,
    args: [
      cliente_id,
      titulo,
      descripcion,
      estado,
      precio_total,
      anticipo,
      saldo_pendiente,
      fecha_pedido,
      fecha_entrega,
      id,
    ],
  });

  return getPedidoById(id);
}

export async function deletePedido(id: string): Promise<boolean> {
  await initDb();
  const db = getDb();
  const res = await db.execute({
    sql: `DELETE FROM pedidos WHERE id = ?`,
    args: [id],
  });
  return res.rowsAffected > 0;
}

export async function getResumenFinanciero(): Promise<ResumenFinanciero> {
  await initDb();
  const db = getDb();
  const res = await db.execute(`
    SELECT 
      COALESCE(SUM(precio_total), 0) as total_facturado,
      (SELECT COALESCE(SUM(monto), 0) FROM movimientos_financieros WHERE tipo = 'ingreso') as total_cobrado,
      (SELECT COALESCE(SUM(monto), 0) FROM movimientos_financieros WHERE tipo = 'ingreso') as total_ingresos,
      (SELECT COALESCE(SUM(monto), 0) FROM movimientos_financieros WHERE tipo = 'egreso') as total_egresos,
      COALESCE(SUM(saldo_pendiente), 0) as total_pendiente,
      COUNT(*) as total_pedidos,
      SUM(CASE WHEN estado NOT IN ('entregado', 'cancelado') THEN 1 ELSE 0 END) as pedidos_activos,
      SUM(CASE WHEN estado = 'terminado' THEN 1 ELSE 0 END) as pedidos_terminados
    FROM pedidos
  `);

  const row = res.rows[0];
  return {
    totalFacturado: roundMoney(Number(row.total_facturado || 0)),
    totalCobrado: roundMoney(Number(row.total_cobrado || 0)),
    totalPendiente: roundMoney(Number(row.total_pendiente || 0)),
    totalIngresos: roundMoney(Number(row.total_ingresos || 0)),
    totalEgresos: roundMoney(Number(row.total_egresos || 0)),
    balance: roundMoney(Number(row.total_ingresos || 0) - Number(row.total_egresos || 0)),
    totalPedidos: Number(row.total_pedidos || 0),
    pedidosActivos: Number(row.pedidos_activos || 0),
    pedidosTerminados: Number(row.pedidos_terminados || 0),
  };
}

export async function registerOrderPayment(
  pedidoId: string,
  data: { id?: string; monto: number; fecha: string; concepto?: string }
): Promise<Pedido | null> {
  await initDb();
  const db = getDb();
  const transaction = await db.transaction("write");

  try {
    const orderResult = await transaction.execute({
      sql: `SELECT id, titulo, precio_total, anticipo FROM pedidos WHERE id = ?`,
      args: [pedidoId],
    });
    if (!orderResult.rows.length) {
      await transaction.rollback();
      return null;
    }

    const order = orderResult.rows[0];
    const movementId =
      data.id || `abo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    if (data.id) {
      const existingPayment = await transaction.execute({
        sql: `SELECT pedido_id FROM movimientos_financieros WHERE id = ?`,
        args: [movementId],
      });
      if (existingPayment.rows.length) {
        if (String(existingPayment.rows[0].pedido_id) !== pedidoId) {
          throw new DataValidationError("El identificador del abono ya está en uso.");
        }
        await transaction.commit();
        return getPedidoById(pedidoId);
      }
    }
    const paymentsResult = await transaction.execute({
      sql: `SELECT COALESCE(SUM(monto), ?) as total
        FROM movimientos_financieros
        WHERE pedido_id = ? AND categoria = 'abono_pedido'`,
      args: [Number(order.anticipo), pedidoId],
    });
    const currentPaid = roundMoney(Number(paymentsResult.rows[0].total));
    const amount = roundMoney(Number(data.monto));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new DataValidationError("El abono debe ser mayor que cero.");
    }
    if (amount > Number(order.precio_total) - currentPaid + 0.000001) {
      throw new DataValidationError("El abono no puede superar el saldo pendiente.");
    }

    const createdAt = new Date().toISOString();
    const newPaid = roundMoney(currentPaid + amount);
    await transaction.execute({
      sql: `INSERT INTO movimientos_financieros
        (id, tipo, categoria, concepto, monto, fecha, pedido_id, pedido_titulo, created_at)
        VALUES (?, 'ingreso', 'abono_pedido', ?, ?, ?, ?, ?, ?)`,
      args: [
        movementId,
        data.concepto?.trim() || `Abono de pedido: ${String(order.titulo)}`,
        amount,
        data.fecha,
        pedidoId,
        String(order.titulo),
        createdAt,
      ],
    });
    await transaction.execute({
      sql: `UPDATE pedidos SET anticipo = ?, saldo_pendiente = ? WHERE id = ?`,
      args: [
        newPaid,
        roundMoney(Math.max(0, Number(order.precio_total) - newPaid)),
        pedidoId,
      ],
    });
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }

  return getPedidoById(pedidoId);
}

export async function getPaymentsForOrder(
  pedidoId: string
): Promise<MovimientoFinanciero[]> {
  await initDb();
  const db = getDb();
  const result = await db.execute({
    sql: `SELECT * FROM movimientos_financieros
      WHERE tipo = 'ingreso' AND categoria = 'abono_pedido' AND pedido_id = ?
      ORDER BY fecha DESC, created_at DESC`,
    args: [pedidoId],
  });
  return result.rows.map(mapMovimiento);
}

export async function getMovimientosFinancieros(): Promise<MovimientoFinanciero[]> {
  await initDb();
  const db = getDb();
  const result = await db.execute(`
    SELECT * FROM movimientos_financieros
    ORDER BY fecha DESC, created_at DESC
    LIMIT 200
  `);
  return result.rows.map(mapMovimiento);
}

function mapMovimiento(row: Record<string, unknown>): MovimientoFinanciero {
  return {
    id: String(row.id),
    tipo: String(row.tipo) as MovimientoFinanciero["tipo"],
    categoria: String(row.categoria),
    concepto: String(row.concepto),
    monto: roundMoney(Number(row.monto)),
    fecha: String(row.fecha),
    pedido_id: row.pedido_id ? String(row.pedido_id) : null,
    pedido_titulo: row.pedido_titulo ? String(row.pedido_titulo) : null,
    created_at: String(row.created_at),
  };
}

export async function createEgreso(data: {
  id?: string;
  categoria: CategoriaEgreso;
  concepto: string;
  monto: number;
  fecha: string;
}): Promise<MovimientoFinanciero> {
  await initDb();
  const db = getDb();
  const movement: MovimientoFinanciero = {
    id:
      data.id || `egr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    tipo: "egreso",
    categoria: data.categoria,
    concepto: data.concepto.trim(),
    monto: roundMoney(data.monto),
    fecha: data.fecha,
    pedido_id: null,
    pedido_titulo: null,
    created_at: new Date().toISOString(),
  };
  await db.execute({
    sql: `INSERT OR IGNORE INTO movimientos_financieros
      (id, tipo, categoria, concepto, monto, fecha, created_at)
      VALUES (?, 'egreso', ?, ?, ?, ?, ?)`,
    args: [
      movement.id,
      movement.categoria,
      movement.concepto,
      movement.monto,
      movement.fecha,
      movement.created_at,
    ],
  });
  const saved = await db.execute({
    sql: `SELECT * FROM movimientos_financieros WHERE id = ?`,
    args: [movement.id],
  });
  return saved.rows[0] ? mapMovimiento(saved.rows[0]) : movement;
}

export async function getConfiguracionAvisos(): Promise<ConfiguracionAvisos> {
  await initDb();
  const db = getDb();
  const result = await db.execute({
    sql: `SELECT valor FROM configuracion_app WHERE clave = 'avisos_entrega'`,
    args: [],
  });
  const value = result.rows[0]?.valor;
  if (typeof value !== "string") {
    throw new Error("No se encontró la configuración de avisos de entrega.");
  }
  const parsed = JSON.parse(value) as ConfiguracionAvisos;
  return { enabled: parsed.enabled, daysBefore: parsed.daysBefore };
}

export async function updateConfiguracionAvisos(
  config: ConfiguracionAvisos
): Promise<ConfiguracionAvisos> {
  await initDb();
  const db = getDb();
  await db.execute({
    sql: `UPDATE configuracion_app SET valor = ? WHERE clave = 'avisos_entrega'`,
    args: [JSON.stringify(config)],
  });
  return config;
}
