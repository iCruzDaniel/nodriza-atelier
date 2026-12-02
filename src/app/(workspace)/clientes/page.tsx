"use client";

import { useState, useEffect } from "react";
import { Cliente } from "@/lib/types";
import { WorkspaceTopbar } from "@/components/WorkspaceTopbar";
import { ClientCard } from "@/components/clientes/ClientCard";
import { ClientModal } from "@/components/clientes/ClientModal";
import { NewClientModal } from "@/components/clientes/NewClientModal";
import { NewOrderModal } from "@/components/financiera/NewOrderModal";
import { Search, UserPlus, Users, RefreshCw } from "lucide-react";

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state
  const [selectedCliente, setSelectedCliente] = useState<Cliente | null>(null);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);

  // New order for specific client state
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [targetClienteForOrder, setTargetClienteForOrder] = useState<Cliente | null>(null);

  const fetchClientes = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/clientes");
      if (res.ok) {
        const data = await res.json();
        setClientes(data);
      }
    } catch (err) {
      console.error("Error fetching clientes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClientes();
  }, []);

  const handleOpenClientModal = (cliente: Cliente) => {
    setSelectedCliente(cliente);
    setIsClientModalOpen(true);
  };

  const handleUpdateClienteInList = (updated: Cliente) => {
    setClientes((prev) =>
      prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c))
    );
    setSelectedCliente(updated);
  };

  const handleDeleteClienteInList = (id: string) => {
    setClientes((prev) => prev.filter((c) => c.id !== id));
  };

  const handleClientCreated = (newClient: Cliente) => {
    setClientes((prev) => [newClient, ...prev]);
  };

  const handleNewOrderForClient = (cliente: Cliente) => {
    setTargetClienteForOrder(cliente);
    setIsNewOrderModalOpen(true);
  };

  // Filter clientes by search
  const filteredClientes = clientes.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.nombre.toLowerCase().includes(q) ||
      c.telefono.toLowerCase().includes(q) ||
      (c.email && c.email.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-full">
      {/* 1. LAYER 1: Integrated Sticky Topbar (Title + "+ Nuevo Cliente" + Calendar + DB status) */}
      <WorkspaceTopbar
        title="Fichas de Clientes"
        subtitle="Gestiona los contactos, medidas anatómicas de corte y patronaje de cada cliente."
        badge="Taller de Confección"
        icon={Users}
        actionLabel="Nuevo Cliente"
        actionIcon={UserPlus}
        onAction={() => setIsNewClientModalOpen(true)}
      />

      <div className="px-3.5 sm:px-6 lg:px-8 py-3 sm:py-5 max-w-7xl mx-auto space-y-3.5 sm:space-y-4">
        {/* 2. LAYER 2: Sticky Search Bar (Sticky directly below Topbar) */}
        <div className="sticky top-[4.5625rem] sm:top-[5.0625rem] z-20 bg-white/95 backdrop-blur-md p-2.5 sm:p-3 rounded-2xl border border-atelier-200/90 shadow-xs transition-all duration-300">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-atelier-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, teléfono o correo..."
                className="w-full pl-10 pr-4 py-1.5 sm:py-2 text-xs sm:text-sm bg-atelier-50/60 border border-atelier-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-atelier-500 text-atelier-900"
              />
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-atelier-600 px-1 sm:px-2 shrink-0">
              <span>
                <strong>{filteredClientes.length}</strong> {filteredClientes.length === 1 ? "cliente" : "clientes"}
              </span>
              <button
                onClick={fetchClientes}
                title="Refrescar lista"
                className="p-1.5 rounded-lg hover:bg-atelier-100 text-atelier-500 hover:text-atelier-800 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>
        </div>

        {/* 3. LAYER 3: Cards Grid (Scrolls freely underneath the sticky layers) */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5 sm:gap-5 pt-1">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-atelier-200 p-4 sm:p-5 shadow-xs animate-pulse space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-atelier-200 rounded-xl"></div>
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-atelier-200 rounded w-3/4"></div>
                    <div className="h-3 bg-atelier-100 rounded w-1/2"></div>
                  </div>
                </div>
                <div className="h-16 bg-atelier-50 rounded-xl"></div>
              </div>
            ))}
          </div>
        ) : filteredClientes.length === 0 ? (
          <div className="text-center py-12 sm:py-16 bg-white rounded-3xl border border-dashed border-atelier-200 p-6 sm:p-8 shadow-xs">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-atelier-100 text-atelier-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-atelier-950">
              No se encontraron clientes
            </h3>
            <p className="text-xs sm:text-sm text-atelier-500 max-w-md mx-auto mt-1 mb-5">
              {searchQuery
                ? "Prueba cambiando el criterio de búsqueda."
                : "Comienza registrando tu primera ficha de cliente con sus medidas de confección."}
            </p>
            {!searchQuery && (
              <button
                onClick={() => setIsNewClientModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-atelier-900 text-white text-xs font-semibold hover:bg-atelier-800 active:scale-98 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>Crear Primer Cliente</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5 sm:gap-5 pt-1">
            {filteredClientes.map((cliente) => (
              <ClientCard
                key={cliente.id}
                cliente={cliente}
                onOpenModal={handleOpenClientModal}
              />
            ))}
          </div>
        )}
      </div>

      {/* Client Detail Modal */}
      <ClientModal
        cliente={selectedCliente}
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
        onUpdateCliente={handleUpdateClienteInList}
        onDeleteCliente={handleDeleteClienteInList}
        onNewOrderForClient={handleNewOrderForClient}
      />

      {/* New Client Modal */}
      <NewClientModal
        isOpen={isNewClientModalOpen}
        onClose={() => setIsNewClientModalOpen(false)}
        onClientCreated={handleClientCreated}
      />

      {/* New Order Modal (from client modal trigger) */}
      <NewOrderModal
        isOpen={isNewOrderModalOpen}
        onClose={() => {
          setIsNewOrderModalOpen(false);
          setTargetClienteForOrder(null);
        }}
        preselectedClient={targetClienteForOrder}
        onOrderCreated={() => {
          fetchClientes();
        }}
      />
    </div>
  );
}
