"use client";

import { FormEvent, useState, useEffect } from "react";
import { MovimientoFinanciero, Pedido, EstadoPedido } from "@/lib/types";
import { 
  X, 
  Calendar, 
  User, 
  Phone, 
  Trash2, 
  Save, 
  Edit2, 
  FileText,
  DollarSign
} from "lucide-react";
import { formatCurrency, formatDate, ESTADO_CONFIG } from "@/lib/utils";
import { getCsrfToken } from "@/lib/csrf";

function getLocalDate() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

interface OrderDetailModalProps {
  pedido: Pedido | null;
  isOpen: boolean;
  onClose: () => void;
  onOrderUpdated: (updated: Pedido) => void;
  onOrderDeleted: (id: string) => void;
}

export function OrderDetailModal({
  pedido,
  isOpen,
  onClose,
  onOrderUpdated,
  onOrderDeleted,
}: OrderDetailModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [payments, setPayments] = useState<MovimientoFinanciero[]>([]);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(getLocalDate);
  const [isRegisteringPayment, setIsRegisteringPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const [formData, setFormData] = useState({
    titulo: "",
    descripcion: "",
    estado: "pendiente" as EstadoPedido,
    precio_total: 0,
    fecha_entrega: "",
  });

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
    if (pedido) {
      setFormData({
        titulo: pedido.titulo || "",
        descripcion: pedido.descripcion || "",
        estado: pedido.estado || "pendiente",
        precio_total: pedido.precio_total || 0,
        fecha_entrega: pedido.fecha_entrega || "",
      });
      setIsEditing(false);
    }
  }, [pedido]);

  useEffect(() => {
    if (!isOpen || !pedido) return;
    setPaymentAmount("");
    setPaymentDate(getLocalDate());
    setPaymentError("");
    fetch(`/api/pedidos/${pedido.id}/abonos`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "No se pudieron cargar los abonos.");
        setPayments(data);
      })
      .catch((error: unknown) => {
        console.error("Error loading order payments:", error);
        setPaymentError(
          error instanceof Error ? error.message : "Error al cargar los abonos."
        );
      });
  }, [isOpen, pedido?.id]);

  if (!isOpen || !pedido) return null;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/pedidos/${pedido.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": getCsrfToken(),
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        const updated = await res.json();
        onOrderUpdated(updated);
        setIsEditing(false);
      } else {
        alert("Error al actualizar pedido");
      }
    } catch (err) {
      console.error(err);
      alert("Error de red");
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStatusChange = async (newStatus: EstadoPedido) => {
    try {
      const res = await fetch(`/api/pedidos/${pedido.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": getCsrfToken(),
        },
        body: JSON.stringify({ estado: newStatus }),
      });
      if (res.ok) {
        const updated = await res.json();
        onOrderUpdated(updated);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegisterPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsRegisteringPayment(true);
    setPaymentError("");
    try {
      const response = await fetch(`/api/pedidos/${pedido.id}/abonos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": getCsrfToken(),
        },
        body: JSON.stringify({ monto: Number(paymentAmount), fecha: paymentDate }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo registrar el abono.");
      onOrderUpdated(data as Pedido);
      setPaymentAmount("");
      const historyResponse = await fetch(`/api/pedidos/${pedido.id}/abonos`);
      if (!historyResponse.ok) {
        throw new Error("El abono se guardó, pero no se pudo actualizar el historial.");
      }
      setPayments(await historyResponse.json());
    } catch (error) {
      console.error("Error registering order payment:", error);
      setPaymentError(
        error instanceof Error ? error.message : "Error al registrar el abono."
      );
    } finally {
      setIsRegisteringPayment(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`¿Eliminar el pedido "${pedido.titulo}"?`)) return;
    try {
      const res = await fetch(`/api/pedidos/${pedido.id}`, {
        method: "DELETE",
        headers: { "X-CSRF-Token": getCsrfToken() },
      });
      if (res.ok) {
        onOrderDeleted(pedido.id);
        onClose();
      } else {
        alert("Error al eliminar pedido");
      }
    } catch (err) {
      console.error(err);
      alert("Error de conexión");
    }
  };

  const currentStatusConfig =
    ESTADO_CONFIG[pedido.estado] || ESTADO_CONFIG.pendiente;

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
        <div className="p-4 sm:p-5 md:p-6 border-b border-atelier-100 bg-atelier-50/70 flex items-start justify-between gap-3 shrink-0">
          <div className="flex-1 min-w-0 pr-2">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold ${currentStatusConfig.bg} ${currentStatusConfig.text} border ${currentStatusConfig.border}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${currentStatusConfig.dot}`}
                ></span>
                {currentStatusConfig.label}
              </span>
              <span className="text-[11px] text-atelier-400">ID: {pedido.id}</span>
            </div>

            {isEditing ? (
              <input
                type="text"
                value={formData.titulo}
                onChange={(e) =>
                  setFormData({ ...formData, titulo: e.target.value })
                }
                className="w-full text-base sm:text-lg md:text-xl font-bold font-serif text-atelier-950 border border-atelier-300 rounded-xl px-3 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-atelier-500"
              />
            ) : (
              <h2 className="text-lg sm:text-xl md:text-2xl font-serif font-bold text-atelier-950 truncate">
                {pedido.titulo}
              </h2>
            )}

            {/* Linked Client Info */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-atelier-600">
              <span className="inline-flex items-center gap-1.5 font-semibold text-atelier-900 truncate">
                <User className="w-3.5 h-3.5 text-atelier-500 shrink-0" />
                <span className="truncate">{pedido.cliente_nombre || "Cliente"}</span>
              </span>
              {pedido.cliente_telefono && (
                <span className="inline-flex items-center gap-1 text-atelier-500">
                  <Phone className="w-3 h-3 text-atelier-400 shrink-0" />
                  <span>{pedido.cliente_telefono}</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="p-2 sm:p-2.5 text-atelier-600 hover:text-atelier-950 rounded-xl hover:bg-atelier-100 transition-colors"
                title="Editar pedido"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-atelier-900 text-white text-xs font-semibold hover:bg-atelier-800 active:scale-98 transition-all"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? "Guardando..." : "Guardar"}</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 sm:p-2.5 text-atelier-400 hover:text-atelier-800 rounded-xl hover:bg-atelier-100 transition-colors"
              aria-label="Cerrar modal (Esc)"
              title="Cerrar (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 md:p-6 overflow-y-auto flex-1 space-y-5">
          {/* Quick status selector */}
          <div className="p-3 sm:p-3.5 bg-atelier-50/70 rounded-xl border border-atelier-200/80">
            <span className="block text-[11px] sm:text-xs font-bold text-atelier-800 uppercase tracking-wider mb-2">
              Estado de Producción
            </span>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {(
                [
                  "pendiente",
                  "en_confeccion",
                  "prueba",
                  "terminado",
                  "entregado",
                  "cancelado",
                ] as EstadoPedido[]
              ).map((st) => {
                const conf = ESTADO_CONFIG[st];
                const isSelected = isEditing
                  ? formData.estado === st
                  : pedido.estado === st;

                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      if (isEditing) {
                        setFormData({ ...formData, estado: st });
                      } else {
                        handleQuickStatusChange(st);
                      }
                    }}
                    className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                      isSelected
                        ? `${conf.bg} ${conf.text} ${conf.border} ring-2 ring-atelier-700/20 font-bold shadow-xs`
                        : "bg-white text-atelier-600 border-atelier-200 hover:bg-atelier-100/50"
                    }`}
                  >
                    {conf.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed Description */}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <FileText className="w-4 h-4 text-atelier-700" />
              <label className="text-xs font-bold text-atelier-900 uppercase tracking-wider">
                Descripción Detallada del Trabajo
              </label>
            </div>
            {isEditing ? (
              <textarea
                rows={4}
                value={formData.descripcion}
                onChange={(e) =>
                  setFormData({ ...formData, descripcion: e.target.value })
                }
                className="w-full text-xs sm:text-sm border border-atelier-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-atelier-500 leading-relaxed bg-white"
                placeholder="Detalla las telas, forros, cierres, pruebas y especificaciones de costura..."
              />
            ) : (
              <div className="p-3.5 sm:p-4 rounded-xl bg-white border border-atelier-200 text-xs sm:text-sm text-atelier-800 whitespace-pre-wrap leading-relaxed shadow-xs">
                {pedido.descripcion}
              </div>
            )}
          </div>

          {/* Financial Breakdown & Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {/* Money Box */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-atelier-50/60 border border-atelier-200/80 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-atelier-900 uppercase tracking-wider">
                <DollarSign className="w-3.5 h-3.5 text-atelier-700 shrink-0" />
                Resumen Económico
              </div>

              {isEditing ? (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-atelier-600">
                      Precio Total (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.precio_total}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          precio_total: Number(e.target.value),
                        })
                      }
                      className="w-full text-sm font-bold border border-atelier-300 rounded-lg px-2.5 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-atelier-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-atelier-600">
                      Abonado hasta ahora
                    </label>
                    <p className="mt-1 text-sm font-bold text-emerald-800">
                      {formatCurrency(pedido.anticipo)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-atelier-600">Precio Total:</span>
                    <span className="font-bold text-sm text-atelier-950 font-serif">
                      {formatCurrency(pedido.precio_total)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-emerald-700">
                    <span>Total abonado:</span>
                    <span className="font-semibold">
                      {formatCurrency(pedido.anticipo)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-atelier-200 flex justify-between items-center">
                    <span className="font-bold text-atelier-800">
                      Saldo Pendiente:
                    </span>
                    <span
                      className={`font-bold text-sm ${
                        pedido.saldo_pendiente > 0
                          ? "text-amber-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {formatCurrency(pedido.saldo_pendiente)}
                    </span>
                  </div>
                </div>
              )}

              {!isEditing && (
                <div className="space-y-3 border-t border-atelier-200/80 pt-3">
                  {pedido.saldo_pendiente > 0 && (
                    <form onSubmit={handleRegisterPayment} className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-atelier-700">
                        Registrar abono
                      </p>
                      <div className="flex items-end gap-2">
                        <label className="min-w-0 flex-1 text-[11px] font-medium text-atelier-600">
                          Importe (€)
                          <input
                            required
                            type="number"
                            min="0.01"
                            max={pedido.saldo_pendiente}
                            step="0.01"
                            value={paymentAmount}
                            onChange={(event) => setPaymentAmount(event.target.value)}
                            className="mt-1 w-full rounded-lg border border-atelier-300 bg-white px-2.5 py-2 text-sm text-atelier-900 focus:outline-none focus:ring-2 focus:ring-atelier-500"
                          />
                        </label>
                        <label className="min-w-0 flex-1 text-[11px] font-medium text-atelier-600">
                          Fecha
                          <input
                            required
                            type="date"
                            value={paymentDate}
                            onChange={(event) => setPaymentDate(event.target.value)}
                            className="mt-1 w-full rounded-lg border border-atelier-300 bg-white px-2 py-2 text-sm text-atelier-900 focus:outline-none focus:ring-2 focus:ring-atelier-500"
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={isRegisteringPayment}
                          className="shrink-0 rounded-lg bg-atelier-900 px-3 py-2 text-xs font-semibold text-white hover:bg-atelier-800 disabled:opacity-50"
                        >
                          {isRegisteringPayment ? "…" : "Abonar"}
                        </button>
                      </div>
                    </form>
                  )}
                  {paymentError && (
                    <p role="alert" className="text-xs text-rose-700">
                      {paymentError}
                    </p>
                  )}
                  {payments.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-atelier-600">
                        Historial de abonos
                      </p>
                      {payments.map((payment) => (
                        <div
                          key={payment.id}
                          className="flex justify-between gap-2 text-[11px] text-atelier-600"
                        >
                          <span>{formatDate(payment.fecha)}</span>
                          <span className="truncate">{payment.concepto}</span>
                          <span className="shrink-0 font-semibold text-emerald-800">
                            {formatCurrency(payment.monto)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Dates Box */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-atelier-50/60 border border-atelier-200/80 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-atelier-900 uppercase tracking-wider">
                <Calendar className="w-3.5 h-3.5 text-atelier-700 shrink-0" />
                Plazos de Entrega
              </div>

              {isEditing ? (
                <div>
                  <label className="block text-[11px] font-semibold text-atelier-600 mb-1">
                    Fecha de Entrega Comprometida
                  </label>
                  <input
                    type="date"
                    value={formData.fecha_entrega}
                    onChange={(e) =>
                      setFormData({ ...formData, fecha_entrega: e.target.value })
                    }
                    className="w-full text-xs border border-atelier-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-atelier-500"
                  />
                </div>
              ) : (
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-atelier-600">Fecha de Encargo:</span>
                    <span className="font-medium text-atelier-800">
                      {formatDate(pedido.fecha_pedido)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-atelier-600">Fecha de Entrega:</span>
                    <span className="font-bold text-atelier-950 bg-white px-2 py-0.5 rounded border border-atelier-200">
                      {formatDate(pedido.fecha_entrega)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 px-4 sm:px-6 border-t border-atelier-100 bg-atelier-50/50 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Eliminar Pedido</span>
          </button>

          <div className="flex items-center gap-2">
            {isEditing && (
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold text-atelier-700 hover:bg-atelier-200/60 transition-colors"
              >
                Cancelar
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-atelier-900 text-white text-xs font-semibold hover:bg-atelier-800 active:scale-98 transition-all"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
