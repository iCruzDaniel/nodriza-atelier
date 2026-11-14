"use client";

import { useState, useEffect } from "react";
import { Pedido } from "@/lib/types";
import { WorkspaceTopbar } from "@/components/WorkspaceTopbar";
import { OrderDetailModal } from "@/components/financiera/OrderDetailModal";
import { NewOrderModal } from "@/components/financiera/NewOrderModal";
import {
  Plus,
  ShoppingBag,
  Search,
  Filter,
  Calendar,
  User,
  Phone,
  RefreshCw,
} from "lucide-react";
import { formatCurrency, formatDate, ESTADO_CONFIG } from "@/lib/utils";

export default function PedidosPage() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEstado, setSelectedEstado] = useState<string>("todos");

  // Modals state
  const [selectedPedido, setSelectedPedido] = useState<Pedido | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const pedidosRes = await fetch("/api/pedidos");

      if (pedidosRes.ok) {
        const pData = await pedidosRes.json();
        setPedidos(pData);
      }
    } catch (err) {
      console.error("Error fetching financiera data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenDetail = (pedido: Pedido) => {
    setSelectedPedido(pedido);
    setIsDetailModalOpen(true);
  };

  const handleOrderUpdated = (updated: Pedido) => {
    setPedidos((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    setSelectedPedido(updated);
  };

  const handleOrderDeleted = (id: string) => {
    setPedidos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleOrderCreated = (newOrder: Pedido) => {
    setPedidos((prev) => [newOrder, ...prev]);
  };

  // Filtered list
  const filteredPedidos = pedidos.filter((p) => {
    const matchesSearch =
      p.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.descripcion.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.cliente_nombre &&
        p.cliente_nombre.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesEstado =
      selectedEstado === "todos" || p.estado === selectedEstado;

    return matchesSearch && matchesEstado;
  });

  return (
    <div className="flex flex-col min-h-full">
      <div className="sticky top-0 z-30 w-full border-b border-atelier-200/70 bg-atelier-50/95 pb-3 shadow-sm backdrop-blur-md sm:pb-4">
        <WorkspaceTopbar
          sticky={false}
          compactScrollThreshold={80}
          expandScrollThreshold={16}
          title="Pedidos del Taller"
          subtitle="Controla encargos, entregas, estados de confección y pagos."
          badge="Gestión de Pedidos"
          icon={ShoppingBag}
          actionLabel="Nuevo Pedido"
          actionIcon={Plus}
          onAction={() => setIsNewOrderModalOpen(true)}
        />

        <div className="px-3.5 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="bg-white/95 backdrop-blur-md p-2.5 sm:p-3 rounded-2xl border border-atelier-200/90 shadow-xs space-y-2.5 mb-1">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-atelier-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por prenda, cliente o detalle de confección..."
                  className="w-full pl-10 pr-4 py-1.5 sm:py-2 text-xs sm:text-sm bg-atelier-50/60 border border-atelier-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-atelier-500 text-atelier-900"
                />
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-atelier-600 px-1 shrink-0">
                <span>
                  <strong>{filteredPedidos.length}</strong>{" "}
                  {filteredPedidos.length === 1 ? "pedido" : "pedidos"}
                </span>
                <button
                  onClick={fetchData}
                  title="Refrescar lista"
                  className="p-1.5 rounded-lg hover:bg-atelier-100 text-atelier-500 hover:text-atelier-800 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            {/* State filter pills — horizontally scrollable on mobile */}
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none pb-0.5 text-xs">
              <span className="text-atelier-400 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider pr-1 flex items-center gap-1 shrink-0">
                <Filter className="w-3 h-3" /> Estado:
              </span>
              {[
                { id: "todos", label: "Todos" },
                { id: "pendiente", label: "Pendientes" },
                { id: "en_confeccion", label: "En Confección" },
                { id: "prueba", label: "Pruebas" },
                { id: "terminado", label: "Terminados" },
                { id: "entregado", label: "Entregados" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedEstado(tab.id)}
                  className={`px-2.5 sm:px-3 py-1 rounded-xl font-medium shrink-0 transition-all active:scale-98 text-xs ${
                    selectedEstado === tab.id
                      ? "bg-atelier-900 text-white shadow-xs font-semibold"
                      : "bg-atelier-100 text-atelier-700 hover:bg-atelier-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="px-3.5 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto pb-8 pt-4 sm:pt-5">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-atelier-200 p-4 sm:p-5 shadow-xs animate-pulse space-y-3"
              >
                <div className="h-4 bg-atelier-200 rounded w-1/3"></div>
                <div className="h-3 bg-atelier-100 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : filteredPedidos.length === 0 ? (
          <div className="text-center py-16 text-atelier-500">
            <ShoppingBag className="w-12 h-12 mx-auto mb-3 text-atelier-300" />
            <p className="text-sm font-medium">No hay pedidos que mostrar</p>
            {searchQuery || selectedEstado !== "todos" ? (
              <p className="text-xs mt-1 text-atelier-400">
                Prueba cambiando los filtros de búsqueda
              </p>
            ) : (
              <p className="text-xs mt-1 text-atelier-400">
                Crea el primer pedido del taller
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPedidos.map((pedido) => {
              const st = ESTADO_CONFIG[pedido.estado] ?? ESTADO_CONFIG["pendiente"];
              const percentPaid =
                pedido.precio_total > 0
                  ? Math.round((pedido.anticipo / pedido.precio_total) * 100)
                  : 0;

              return (
                <div
                  key={pedido.id}
                  onClick={() => handleOpenDetail(pedido)}
                  className="group bg-white rounded-2xl border border-atelier-200/80 shadow-xs hover:shadow-md hover:border-atelier-300 transition-all duration-200 cursor-pointer p-4 sm:p-5 flex flex-col md:flex-row md:items-start gap-4"
                >
                  {/* Order Info */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    {/* Top meta row */}
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold border ${st.bg} ${st.text} ${st.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`}></span>
                        {st.label}
                      </span>

                      <span className="text-[11px] sm:text-xs text-atelier-400 font-medium">
                        Pedido #{pedido.id.slice(-6)}
                      </span>

                      <div className="inline-flex items-center gap-1 text-[11px] sm:text-xs text-atelier-700 bg-atelier-50 px-2 py-0.5 rounded-md border border-atelier-200/60">
                        <Calendar className="w-3 h-3 text-atelier-500 shrink-0" />
                        <span>Entrega: {formatDate(pedido.fecha_entrega)}</span>
                      </div>
                    </div>

                    <h3 className="font-serif font-bold text-sm sm:text-base md:text-lg text-atelier-950 group-hover:text-atelier-700 transition-colors truncate">
                      {pedido.titulo}
                    </h3>

                    {/* Detailed description excerpt */}
                    <p className="text-xs sm:text-sm text-atelier-600 line-clamp-2 leading-relaxed">
                      {pedido.descripcion}
                    </p>

                    {/* Linked client info */}
                    <div className="pt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-atelier-500">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-atelier-800">
                        <User className="w-3.5 h-3.5 text-atelier-400 shrink-0" />
                        <span>{pedido.cliente_nombre || "Cliente"}</span>
                      </span>
                      {pedido.cliente_telefono && (
                        <span className="inline-flex items-center gap-1 text-atelier-500">
                          <Phone className="w-3 h-3 text-atelier-400 shrink-0" />
                          <span>{pedido.cliente_telefono}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Financial Status Box */}
                  <div className="w-full md:w-72 lg:w-80 bg-atelier-50/70 rounded-xl p-3 sm:p-3.5 border border-atelier-200/70 flex flex-col justify-between shrink-0">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-atelier-500">Total:</span>
                      <span className="text-base sm:text-lg font-bold font-serif text-atelier-950">
                        {formatCurrency(pedido.precio_total)}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="my-1.5 sm:my-2">
                      <div className="w-full bg-atelier-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            percentPaid === 100 ? "bg-emerald-500" : "bg-amber-600"
                          }`}
                          style={{ width: `${percentPaid}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-[10px] sm:text-[11px] mt-1 text-atelier-500">
                        <span>Pagado: {formatCurrency(pedido.anticipo)}</span>
                        <span>{percentPaid}%</span>
                      </div>
                    </div>

                    <div className="pt-1.5 sm:pt-2 border-t border-atelier-200/80 flex items-center justify-between text-xs">
                      <span className="text-atelier-600 font-medium">Saldo por Cobrar:</span>
                      <span
                        className={`font-bold ${
                          pedido.saldo_pendiente > 0
                            ? "text-amber-800"
                            : "text-emerald-700"
                        }`}
                      >
                        {pedido.saldo_pendiente > 0
                          ? formatCurrency(pedido.saldo_pendiente)
                          : "Completado"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      <OrderDetailModal
        pedido={selectedPedido}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        onOrderUpdated={handleOrderUpdated}
        onOrderDeleted={handleOrderDeleted}
      />

      {/* New Order Modal */}
      <NewOrderModal
        isOpen={isNewOrderModalOpen}
        onClose={() => setIsNewOrderModalOpen(false)}
        onOrderCreated={handleOrderCreated}
      />
    </div>
  );
}
