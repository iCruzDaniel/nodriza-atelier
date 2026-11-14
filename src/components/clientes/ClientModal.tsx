"use client";

import { useState, useEffect } from "react";
import { Cliente, Medidas, Pedido } from "@/lib/types";
import { 
  X, 
  Phone, 
  Mail, 
  MapPin, 
  Ruler, 
  Scissors, 
  ShoppingBag, 
  Save, 
  Edit2, 
  Trash2, 
  ExternalLink,
  Plus
} from "lucide-react";
import { formatCurrency, formatDate, ESTADO_CONFIG } from "@/lib/utils";
import { getCsrfToken } from "@/lib/csrf";

interface ClientModalProps {
  cliente: Cliente | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateCliente: (updated: Cliente) => void;
  onDeleteCliente: (id: string) => void;
  onNewOrderForClient?: (cliente: Cliente) => void;
}

export function ClientModal({
  cliente,
  isOpen,
  onClose,
  onUpdateCliente,
  onDeleteCliente,
  onNewOrderForClient,
}: ClientModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<"medidas" | "pedidos">("medidas");
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loadingPedidos, setLoadingPedidos] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState<{
    nombre: string;
    telefono: string;
    email: string;
    direccion: string;
    notas: string;
    medidas: Medidas;
  }>({
    nombre: "",
    telefono: "",
    email: "",
    direccion: "",
    notas: "",
    medidas: {},
  });

  // Handle ESC key to close modal on PC & Tablets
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
    if (cliente) {
      setFormData({
        nombre: cliente.nombre || "",
        telefono: cliente.telefono || "",
        email: cliente.email || "",
        direccion: cliente.direccion || "",
        notas: cliente.notas || "",
        medidas: { ...(cliente.medidas || {}) },
      });
      setIsEditing(false);
      setActiveTab("medidas");

      // Fetch client's orders
      setLoadingPedidos(true);
      fetch(`/api/pedidos?cliente_id=${cliente.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setPedidos(data);
        })
        .catch((err) => console.error("Error fetching pedidos for client:", err))
        .finally(() => setLoadingPedidos(false));
    }
  }, [cliente]);

  if (!isOpen || !cliente) return null;

  const handleMedidaChange = (field: keyof Medidas, value: string) => {
    setFormData((prev) => ({
      ...prev,
      medidas: {
        ...prev.medidas,
        [field]: value === "" ? null : Number(value),
      },
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/clientes/${cliente.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": getCsrfToken(),
        },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        const updated = await res.json();
        onUpdateCliente(updated);
        setIsEditing(false);
      } else {
        alert("Error al actualizar la ficha del cliente.");
      }
    } catch (error) {
      console.error(error);
      alert("Error de conexión al guardar.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(
        `¿Estás seguro de eliminar a ${cliente.nombre}? También se eliminarán sus pedidos asociados.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/clientes/${cliente.id}`, {
        method: "DELETE",
        headers: { "X-CSRF-Token": getCsrfToken() },
      });
      if (res.ok) {
        onDeleteCliente(cliente.id);
        onClose();
      } else {
        alert("Error al eliminar el cliente.");
      }
    } catch (err) {
      console.error(err);
      alert("Error de red.");
    }
  };

  const cleanPhone = cliente.telefono.replace(/\s+/g, "");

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
        className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-atelier-200 w-full max-w-lg md:max-w-2xl lg:max-w-3xl xl:max-w-4xl max-h-[94dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 md:p-6 border-b border-atelier-100 bg-atelier-50/70 flex items-start justify-between gap-3 shrink-0">
          <div className="flex-1 min-w-0 pr-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-atelier-200 text-atelier-800">
                Ficha de Cliente
              </span>
              <span className="text-[11px] text-atelier-500 truncate">ID: {cliente.id}</span>
            </div>

            {isEditing ? (
              <div className="mt-2.5 space-y-2">
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) =>
                    setFormData({ ...formData, nombre: e.target.value })
                  }
                  className="w-full text-base sm:text-lg md:text-xl font-bold font-serif text-atelier-950 border border-atelier-300 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-atelier-500 bg-white"
                  placeholder="Nombre completo"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={formData.telefono}
                    onChange={(e) =>
                      setFormData({ ...formData, telefono: e.target.value })
                    }
                    className="text-sm border border-atelier-300 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-atelier-500 bg-white"
                    placeholder="Teléfono"
                  />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="text-sm border border-atelier-300 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-atelier-500 bg-white"
                    placeholder="Email (opcional)"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-1.5 sm:mt-2">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold font-serif text-atelier-950 truncate">
                  {cliente.nombre}
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-1.5 text-xs sm:text-sm text-atelier-600">
                  <a
                    href={`https://wa.me/${cleanPhone.replace("+", "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-emerald-700 hover:text-emerald-800 font-semibold transition-colors bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{cliente.telefono}</span>
                    <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                  </a>

                  {cliente.email && (
                    <span className="inline-flex items-center gap-1.5 text-atelier-600 truncate">
                      <Mail className="w-3.5 h-3.5 text-atelier-400 shrink-0" />
                      <span className="truncate">{cliente.email}</span>
                    </span>
                  )}
                  {cliente.direccion && (
                    <span className="inline-flex items-center gap-1.5 text-atelier-600 truncate">
                      <MapPin className="w-3.5 h-3.5 text-atelier-400 shrink-0" />
                      <span className="truncate">{cliente.direccion}</span>
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="p-2 sm:p-2.5 rounded-xl text-atelier-600 hover:text-atelier-900 hover:bg-atelier-100 active:bg-atelier-200 transition-colors"
                title="Editar datos"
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
              className="p-2 sm:p-2.5 rounded-xl text-atelier-400 hover:text-atelier-800 hover:bg-atelier-100 transition-colors"
              aria-label="Cerrar modal (Esc)"
              title="Cerrar (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-atelier-200 px-4 sm:px-6 bg-white overflow-x-auto scrollbar-none shrink-0">
          <button
            onClick={() => setActiveTab("medidas")}
            className={`py-3 sm:py-3.5 px-3 sm:px-5 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
              activeTab === "medidas"
                ? "border-atelier-900 text-atelier-950 font-bold"
                : "border-transparent text-atelier-500 hover:text-atelier-800"
            }`}
          >
            <Ruler className="w-4 h-4 text-atelier-600" />
            <span>Medidas Corporales</span>
          </button>
          <button
            onClick={() => setActiveTab("pedidos")}
            className={`py-3 sm:py-3.5 px-3 sm:px-5 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
              activeTab === "pedidos"
                ? "border-atelier-900 text-atelier-950 font-bold"
                : "border-transparent text-atelier-500 hover:text-atelier-800"
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-atelier-600" />
            <span>Pedidos ({pedidos.length})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 md:p-6 lg:p-8 overflow-y-auto flex-1 space-y-5 sm:space-y-6">
          {activeTab === "medidas" && (
            <div className="space-y-5 sm:space-y-6">
              {/* Note / instruction */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm md:text-base font-bold text-atelier-900">
                    Tabla de Medidas para Confección (cm)
                  </h4>
                  <p className="text-[11px] sm:text-xs text-atelier-500">
                    Parámetros exactos para patronaje, corte y ajustes de sastrería.
                  </p>
                </div>
                {!isEditing && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-xs font-semibold text-atelier-700 hover:text-atelier-950 underline flex items-center gap-1 self-start sm:self-auto"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Modificar medidas</span>
                  </button>
                )}
              </div>

              {/* Grid of Measurements: 2-col on mobile, 3-col on tablets/PC */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
                {[
                  { key: "busto", label: "Pecho / Busto" },
                  { key: "cintura", label: "Cintura" },
                  { key: "cadera", label: "Cadera" },
                  { key: "hombros", label: "Ancho Hombros" },
                  { key: "largo_talle", label: "Largo de Talle" },
                  { key: "largo_manga", label: "Largo Manga" },
                  { key: "largo_prenda", label: "Largo Prenda / Falda" },
                  { key: "cuello", label: "Contorno Cuello" },
                  { key: "tiro", label: "Tiro Pantalón" },
                ].map(({ key, label }) => {
                  const val = isEditing
                    ? (formData.medidas as any)[key] ?? ""
                    : (cliente.medidas as any)?.[key];

                  return (
                    <div
                      key={key}
                      className="p-2.5 sm:p-3.5 rounded-xl bg-atelier-50/70 border border-atelier-200/80 flex flex-col justify-between"
                    >
                      <span className="text-[10px] sm:text-[11px] font-semibold text-atelier-600 uppercase tracking-wider truncate">
                        {label}
                      </span>
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <input
                            type="number"
                            step="0.5"
                            value={val}
                            onChange={(e) =>
                              handleMedidaChange(
                                key as keyof Medidas,
                                e.target.value
                              )
                            }
                            className="w-full bg-white border border-atelier-300 rounded-lg px-2.5 py-1 text-xs sm:text-sm font-bold text-atelier-900 focus:outline-none focus:ring-1 focus:ring-atelier-500"
                            placeholder="0"
                          />
                          <span className="text-[11px] text-atelier-500 shrink-0">cm</span>
                        </div>
                      ) : (
                        <div className="mt-1 flex items-baseline gap-1">
                          <span className="text-base sm:text-xl font-bold text-atelier-950 font-serif">
                            {val !== undefined && val !== null ? val : "—"}
                          </span>
                          {val !== undefined && val !== null && (
                            <span className="text-[11px] text-atelier-500 font-sans">cm</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Notes on posture/measurements */}
              <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50/50 border border-amber-200/60">
                <label className="block text-[11px] sm:text-xs font-bold text-amber-900 uppercase tracking-wider mb-1">
                  Observaciones de Postura y Patronaje
                </label>
                {isEditing ? (
                  <textarea
                    rows={2}
                    value={formData.medidas.notas_medidas || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        medidas: {
                          ...formData.medidas,
                          notas_medidas: e.target.value,
                        },
                      })
                    }
                    className="w-full bg-white border border-amber-300 rounded-lg p-2.5 text-xs sm:text-sm text-atelier-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    placeholder="Ej. hombro caído, caída de tejido, tacón habitual..."
                  />
                ) : (
                  <p className="text-xs sm:text-sm text-atelier-700 leading-relaxed italic">
                    {cliente.medidas.notas_medidas ||
                      "Sin observaciones anatómicas adicionales."}
                  </p>
                )}
              </div>

              {/* General Client Notes */}
              <div>
                <label className="block text-[11px] sm:text-xs font-semibold text-atelier-700 uppercase tracking-wider mb-1">
                  Notas Generales del Cliente
                </label>
                {isEditing ? (
                  <textarea
                    rows={2}
                    value={formData.notas}
                    onChange={(e) =>
                      setFormData({ ...formData, notas: e.target.value })
                    }
                    className="w-full border border-atelier-300 rounded-lg p-2.5 text-xs sm:text-sm text-atelier-900 focus:outline-none focus:ring-1 focus:ring-atelier-500 bg-white"
                    placeholder="Preferencias de telas, cortes favoritos, etc."
                  />
                ) : (
                  <p className="text-xs sm:text-sm text-atelier-600 bg-white border border-atelier-200 rounded-xl p-3 sm:p-3.5 leading-relaxed">
                    {cliente.notas || "Sin notas registradas."}
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === "pedidos" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm md:text-base font-bold text-atelier-900">
                    Historial de Pedidos y Trabajos
                  </h4>
                  <p className="text-[11px] sm:text-xs text-atelier-500">
                    Encargos realizados por este cliente en el taller.
                  </p>
                </div>
                {onNewOrderForClient && (
                  <button
                    onClick={() => onNewOrderForClient(cliente)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-atelier-900 text-white text-xs font-semibold hover:bg-atelier-800 active:scale-98 transition-all self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nuevo Pedido</span>
                  </button>
                )}
              </div>

              {loadingPedidos ? (
                <div className="text-center py-8 text-xs sm:text-sm text-atelier-500">
                  Cargando pedidos...
                </div>
              ) : pedidos.length === 0 ? (
                <div className="text-center py-8 sm:py-10 bg-atelier-50/50 rounded-xl border border-dashed border-atelier-200 p-4">
                  <Scissors className="w-7 h-7 sm:w-8 sm:h-8 text-atelier-400 mx-auto mb-2" />
                  <p className="text-xs sm:text-sm font-semibold text-atelier-700">
                    No hay pedidos registrados para este cliente
                  </p>
                  <p className="text-[11px] sm:text-xs text-atelier-500 mt-1">
                    Puedes crear su primer encargo de confección o arreglo.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 sm:space-y-3">
                  {pedidos.map((ped) => {
                    const st = ESTADO_CONFIG[ped.estado] || ESTADO_CONFIG.pendiente;
                    return (
                      <div
                        key={ped.id}
                        className="p-3.5 sm:p-4 rounded-xl border border-atelier-200 bg-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold ${st.bg} ${st.text} border ${st.border}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`}></span>
                              {st.label}
                            </span>
                            <span className="text-[11px] text-atelier-400">
                              Entrega: {formatDate(ped.fecha_entrega)}
                            </span>
                          </div>
                          <h5 className="font-semibold text-xs sm:text-sm md:text-base text-atelier-950 truncate">
                            {ped.titulo}
                          </h5>
                          <p className="text-[11px] sm:text-xs text-atelier-600 line-clamp-1">
                            {ped.descripcion}
                          </p>
                        </div>

                        <div className="flex md:flex-col justify-between md:text-right pt-2 md:pt-0 border-t md:border-t-0 border-atelier-100 shrink-0">
                          <div className="text-xs sm:text-sm md:text-base font-bold text-atelier-950 font-serif">
                            {formatCurrency(ped.precio_total)}
                          </div>
                          <div className="text-[11px] text-atelier-500">
                            {ped.saldo_pendiente > 0 ? (
                              <span className="text-amber-700 font-medium">
                                Debe: {formatCurrency(ped.saldo_pendiente)}
                              </span>
                            ) : (
                              <span className="text-emerald-700 font-medium">
                                Pagado 100%
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 sm:p-4 md:p-5 px-4 sm:px-6 md:px-8 border-t border-atelier-100 bg-atelier-50/50 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Eliminar Cliente</span>
          </button>

          <div className="flex items-center gap-2">
            {isEditing && (
              <button
                onClick={() => setIsEditing(false)}
                className="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold text-atelier-700 hover:bg-atelier-200/60 transition-colors"
              >
                Cancelar
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-atelier-900 text-white text-xs font-semibold hover:bg-atelier-800 active:scale-98 transition-all"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
