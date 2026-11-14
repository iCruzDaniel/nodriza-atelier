"use client";

import { useState, useEffect } from "react";
import { Cliente, Medidas } from "@/lib/types";
import { X, Ruler, UserPlus } from "lucide-react";
import { getCsrfToken } from "@/lib/csrf";

interface NewClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClientCreated: (client: Cliente) => void;
}

export function NewClientModal({
  isOpen,
  onClose,
  onClientCreated,
}: NewClientModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    nombre: "",
    telefono: "",
    email: "",
    direccion: "",
    notas: "",
  });

  const [medidas, setMedidas] = useState<Medidas>({
    busto: undefined,
    cintura: undefined,
    cadera: undefined,
    hombros: undefined,
    largo_talle: undefined,
    largo_manga: undefined,
    largo_prenda: undefined,
    cuello: undefined,
    tiro: undefined,
    notas_medidas: "",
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

  if (!isOpen) return null;

  const handleMedidaChange = (key: keyof Medidas, val: string) => {
    setMedidas((prev) => ({
      ...prev,
      [key]: val === "" ? undefined : Number(val),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre.trim() || !formData.telefono.trim()) {
      alert("El nombre y el teléfono son campos obligatorios.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/clientes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": getCsrfToken(),
        },
        body: JSON.stringify({
          ...formData,
          medidas,
        }),
      });

      if (res.ok) {
        const nuevoCliente = await res.json();
        onClientCreated(nuevoCliente);
        onClose();
      } else {
        const err = await res.json();
        alert(err.error || "Error al crear cliente");
      }
    } catch (error) {
      console.error(error);
      alert("Error de red al registrar el cliente");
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
              <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif font-bold text-base sm:text-lg text-atelier-950 truncate">
                Registrar Nuevo Cliente
              </h3>
              <p className="text-[11px] sm:text-xs text-atelier-500 truncate">
                Añade los datos de contacto y medidas iniciales de patronaje.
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
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 md:p-6 space-y-5">
          {/* Contact Details */}
          <div>
            <h4 className="text-[11px] sm:text-xs font-bold text-atelier-900 uppercase tracking-wider mb-2.5">
              Datos Personales & Contacto
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              <div>
                <label className="block text-xs font-semibold text-atelier-700 mb-1">
                  Nombre Completo <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) =>
                    setFormData({ ...formData, nombre: e.target.value })
                  }
                  className="w-full text-sm border border-atelier-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-atelier-500 bg-atelier-50/30"
                  placeholder="Ej: Carmen Villalobos"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-atelier-700 mb-1">
                  Teléfono / WhatsApp <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.telefono}
                  onChange={(e) =>
                    setFormData({ ...formData, telefono: e.target.value })
                  }
                  className="w-full text-sm border border-atelier-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-atelier-500 bg-atelier-50/30"
                  placeholder="+34 600 000 000"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-atelier-700 mb-1">
                  Correo Electrónico (Opcional)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full text-sm border border-atelier-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-atelier-500 bg-atelier-50/30"
                  placeholder="carmen@ejemplo.com"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-atelier-700 mb-1">
                  Dirección o Ciudad (Opcional)
                </label>
                <input
                  type="text"
                  value={formData.direccion}
                  onChange={(e) =>
                    setFormData({ ...formData, direccion: e.target.value })
                  }
                  className="w-full text-sm border border-atelier-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-atelier-500 bg-atelier-50/30"
                  placeholder="Calle o barrio de entrega"
                />
              </div>
            </div>
          </div>

          {/* Medidas Section */}
          <div className="pt-2 border-t border-atelier-100">
            <div className="flex items-center gap-2 mb-2.5">
              <Ruler className="w-4 h-4 text-atelier-700" />
              <h4 className="text-[11px] sm:text-xs font-bold text-atelier-900 uppercase tracking-wider">
                Medidas Corporales de Corte (cm)
              </h4>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { key: "busto", label: "Busto / Pecho" },
                { key: "cintura", label: "Cintura" },
                { key: "cadera", label: "Cadera" },
                { key: "hombros", label: "Ancho Hombros" },
                { key: "largo_talle", label: "Largo Talle" },
                { key: "largo_manga", label: "Largo Manga" },
                { key: "largo_prenda", label: "Largo Prenda" },
                { key: "cuello", label: "Cuello" },
                { key: "tiro", label: "Tiro Pantalón" },
              ].map(({ key, label }) => (
                <div key={key} className="bg-atelier-50/60 p-2 sm:p-2.5 rounded-xl border border-atelier-200/80">
                  <label className="block text-[10px] sm:text-[11px] font-semibold text-atelier-600 mb-1 truncate">
                    {label}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={(medidas as any)[key] ?? ""}
                    onChange={(e) =>
                      handleMedidaChange(key as keyof Medidas, e.target.value)
                    }
                    className="w-full bg-white border border-atelier-300 rounded-lg px-2 py-1 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-atelier-500"
                    placeholder="cm"
                  />
                </div>
              ))}
            </div>

            <div className="mt-3">
              <label className="block text-xs font-semibold text-atelier-700 mb-1">
                Detalles de Postura / Notas de Confección
              </label>
              <textarea
                rows={2}
                value={medidas.notas_medidas || ""}
                onChange={(e) =>
                  setMedidas({ ...medidas, notas_medidas: e.target.value })
                }
                className="w-full text-xs sm:text-sm border border-atelier-300 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-atelier-500 bg-white"
                placeholder="Ej. Asimetría en hombros, caída de sisa, gusto por prendas holgadas..."
              />
            </div>
          </div>

          {/* General Notes */}
          <div>
            <label className="block text-xs font-semibold text-atelier-700 mb-1">
              Notas adicionales del cliente
            </label>
            <textarea
              rows={2}
              value={formData.notas}
              onChange={(e) =>
                setFormData({ ...formData, notas: e.target.value })
              }
              className="w-full text-xs sm:text-sm border border-atelier-300 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-atelier-500 bg-white"
              placeholder="Preferencias de estilo, ocasión especial, etc."
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-3 border-t border-atelier-100 flex items-center justify-end gap-2.5 shrink-0">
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
              {isSubmitting ? "Registrando..." : "Guardar Cliente"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
