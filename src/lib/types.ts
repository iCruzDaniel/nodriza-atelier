export interface Medidas {
  busto?: number | null;
  cintura?: number | null;
  cadera?: number | null;
  hombros?: number | null;
  largo_talle?: number | null;
  largo_manga?: number | null;
  largo_prenda?: number | null;
  cuello?: number | null;
  tiro?: number | null;
  notas_medidas?: string | null;
}

export interface Cliente {
  id: string;
  nombre: string;
  telefono: string;
  email?: string | null;
  direccion?: string | null;
  notas?: string | null;
  medidas: Medidas;
  created_at: string;
  total_pedidos?: number;
  pedidos_activos?: number;
}

export type EstadoPedido = 
  | 'pendiente' 
  | 'en_confeccion' 
  | 'prueba' 
  | 'terminado' 
  | 'entregado' 
  | 'cancelado';

export interface Pedido {
  id: string;
  cliente_id: string;
  cliente_nombre?: string;
  cliente_telefono?: string;
  titulo: string;
  descripcion: string;
  estado: EstadoPedido;
  precio_total: number;
  anticipo: number;
  saldo_pendiente: number;
  fecha_pedido: string;
  fecha_entrega: string;
  created_at: string;
}

export interface ResumenFinanciero {
  totalFacturado: number;
  totalCobrado: number;
  totalPendiente: number;
  totalIngresos: number;
  totalEgresos: number;
  balance: number;
  pedidosActivos: number;
  pedidosTerminados: number;
  totalPedidos: number;
}

export type CategoriaEgreso =
  | "mantenimiento"
  | "trabajo_externo"
  | "telas"
  | "nomina"
  | "otro";

export interface MovimientoFinanciero {
  id: string;
  tipo: "ingreso" | "egreso";
  categoria: string;
  concepto: string;
  monto: number;
  fecha: string;
  pedido_id: string | null;
  pedido_titulo: string | null;
  created_at: string;
}

export interface ConfiguracionAvisos {
  enabled: boolean;
  daysBefore: number;
}
