"use client";

import { useState, useEffect } from "react";
import { Cliente, Pedido, EstadoPedido } from "@/lib/types";
import { X, ShoppingBag, User } from "lucide-react";
import { getCsrfToken } from "@/lib/csrf";

interface NewOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderCreated: (order: Pedido) => void;
  preselectedClient?: Cliente | null;
}

export function NewOrderModal({
  isOpen,
  onClose,
  onOrderCreated,
  preselectedClient,
}: NewOrderModalProps) {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [clienteId, setClienteId] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [estado, setEstado] = useState<EstadoPedido>("pendiente");
  const [precioTotal, setPrecioTotal] = useState<string>("");
  const [anticipo, setAnticipo] = useState<string>("");
  const [fechaEntrega, setFechaEntrega] = useState<string>("");

  // Handle ESC key to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      // Default delivery date to 7 days from now
      const defaultDate = new Date(Date.now() + 7 * 24 * 3600 * 1000)
        .toISOString()
        .split("T")[0];
      setFechaEntrega(defaultDate);

      if (preselectedClient) {
        setClienteId(preselectedClient.id);
      } else {
        setClienteId("");
      }

      setTitulo("");
      setDescripcion("");
      setPrecioTotal("");
      setAnticipo("");
      setEstado("pendiente");

      // Load clients for selector
      setLoadingClientes(true);
      fetch("/api/clientes")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setClientes(data);
        })
        .catch((err) => console.error("Error loading clients for order modal:", err))
        .finally(() => setLoadingClientes(false));
    }
  }, [isOpen, preselectedClient]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!clienteId) {
      alert("Por favor selecciona un cliente para este pedido.");
      return;
    }
    if (!titulo.trim() || !descripcion.trim()) {
      alert("Por favor indica el título y la descripción detallada del trabajo.");
      return;
    }
    if (!fechaEntrega) {
      alert("Indica la fecha de entrega del encargo.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/pedidos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": getCsrfToken(),
        },
        body: JSON.stringify({
          cliente_id: clienteId,
          titulo: titulo.trim(),
          descripcion: descripcion.trim(),
          estado,
          precio_total: Number(precioTotal) || 0,
          anticipo: Number(anticipo) || 0,
          fecha_entrega: fechaEntrega,
        }),
      });

      if (res.ok) {
        const nuevoPedido = await res.json();
        onOrderCreated(nuevoPedido);
        onClose();
      } else {
        const err = await res.json();
        alert(err.error || "Error al crear el pedido");
      }
    } catch (err) {
      console.error(err);
      alert("Error de conexión al registrar el pedido");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 md:p-6 lg:p-8 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div 
        className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-atelier-200 w-full max-w-lg md:max-w-xl lg:max-w-2xl max-h-[94dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 md:p-6 border-b border-atelier-100 bg-atelier-50/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-atelier-900 text-white flex items-center justify-center shadow-xs shrink-0">
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif font-bold text-base sm:text-lg text-atelier-950 truncate">
                Nuevo Pedido / Trabajo
              </h3>
              <p className="text-[11px] sm:text-xs text-atelier-500 truncate">
                Vincula el encargo a un cliente y registra las especificaciones de confección.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-atelier-400 hover:text-atelier-800 rounded-xl hover:bg-atelier-100 transition-colors shrink-0"
            aria-label="Cerrar modal (Esc)"
            title="Cerrar (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 md:p-6 space-y-4 sm:space-y-5">
          {/* Client Selection */}
          <div>
            <label className="block text-xs font-bold text-atelier-900 uppercase tracking-wider mb-1.5">
              Cliente Asignado <span className="text-rose-500">*</span>
            </label>
            {preselectedClient ? (
              <div className="flex items-center gap-2 p-2.5 sm:p-3 bg-atelier-50 rounded-xl border border-atelier-200 text-xs sm:text-sm text-atelier-900">
                <User className="w-4 h-4 text-atelier-600 shrink-0" />
                <span className="font-bold truncate">{preselectedClient.nombre}</span>
                <span className="text-atelier-500 shrink-0">({preselectedClient.telefono})</span>
              </div>
            ) : (
              <select
                required
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
                className="w-full text-xs sm:text-sm border border-atelier-300 rounded-xl p-2.5 bg-atelier-50/40 focus:outline-none focus:ring-2 focus:ring-atelier-500 text-atelier-900 font-medium"
              >
                <option value="">-- Seleccionar cliente del taller --</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.telefono})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Job Title */}
          <div>
            <label className="block text-xs font-bold text-atelier-900 uppercase tracking-wider mb-1.5">
              Título del Trabajo / Prenda <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Vestido de novia en seda salvaje, Ajuste de traje 2 piezas..."
              className="w-full text-xs sm:text-sm border border-atelier-300 rounded-xl px-3 py-2 bg-atelier-50/40 focus:outline-none focus:ring-2 focus:ring-atelier-500 font-medium"
            />
          </div>

          {/* Detailed Description */}
          <div>
            <label className="block text-xs font-bold text-atelier-900 uppercase tracking-wider mb-1.5">
              Descripción Detallada de Confección <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Especifica el tipo de tela, forros, cierres, botones, detalles de corte y citas de prueba..."
              className="w-full text-xs sm:text-sm border border-atelier-300 rounded-xl p-3 bg-atelier-50/40 focus:outline-none focus:ring-2 focus:ring-atelier-500 leading-relaxed"
            />
          </div>

          {/* Status & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-bold text-atelier-900 uppercase tracking-wider mb-1.5">
                Estado Inicial
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as EstadoPedido)}
                className="w-full text-xs sm:text-sm border border-atelier-300 rounded-xl p-2.5 bg-atelier-50/40 focus:outline-none focus:ring-2 focus:ring-atelier-500"
              >
                <option value="pendiente">Pendiente (A la espera de tela)</option>
                <option value="en_confeccion">En Confección (Cortando/Cosiendo)</option>
                <option value="prueba">Prueba de Vestuario</option>
                <option value="terminado">Terminado (Listo para entrega)</option>
                <option value="entregado">Entregado</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-atelier-900 uppercase tracking-wider mb-1.5">
                Fecha de Entrega Comprometida <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={fechaEntrega}
                onChange={(e) => setFechaEntrega(e.target.value)}
                className="w-full text-xs sm:text-sm border border-atelier-300 rounded-xl p-2.5 bg-atelier-50/40 focus:outline-none focus:ring-2 focus:ring-atelier-500"
              />
            </div>
          </div>

          {/* Pricing & Advance */}
          <div className="p-3.5 sm:p-4 bg-atelier-50/70 rounded-2xl border border-atelier-200/80">
            <span className="block text-xs font-bold text-atelier-900 uppercase tracking-wider mb-2.5">
              Condiciones Económicas
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs font-semibold text-atelier-700 mb-1">
                  Precio Total del Trabajo (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={precioTotal}
                  onChange={(e) => setPrecioTotal(e.target.value)}
                  placeholder="0.00"
                  className="w-full text-sm font-bold border border-atelier-300 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-atelier-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-atelier-700 mb-1">
                  Abono inicial recibido (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={anticipo}
                  onChange={(e) => setAnticipo(e.target.value)}
                  placeholder="0.00"
                  className="w-full text-sm font-bold border border-atelier-300 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-atelier-500"
                />
              </div>
            </div>

            {Number(precioTotal) > 0 && (
              <div className="mt-3 pt-2.5 border-t border-atelier-200/70 flex justify-between text-xs font-medium">
                <span className="text-atelier-600">Saldo pendiente:</span>
                <span className="text-amber-800 font-bold">
                  {Math.max(0, Number(precioTotal) - (Number(anticipo) || 0)).toFixed(2)} €
                </span>
              </div>
            )}
          </div>

          {/* Submit button */}
          <div className="pt-2 border-t border-atelier-100 flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-atelier-600 hover:bg-atelier-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-atelier-900 text-white text-xs font-semibold hover:bg-atelier-800 active:scale-98 transition-all shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? "Registrando..." : "Crear Pedido"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
