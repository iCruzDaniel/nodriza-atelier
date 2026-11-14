"use client";

import { Cliente } from "@/lib/types";
import { Phone, Ruler, ShoppingBag, ChevronRight, User } from "lucide-react";

interface ClientCardProps {
  cliente: Cliente;
  onOpenModal: (cliente: Cliente) => void;
}

export function ClientCard({ cliente, onOpenModal }: ClientCardProps) {
  // Extract initials
  const initials = cliente.nombre
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const hasMeasurements =
    cliente.medidas &&
    (cliente.medidas.busto ||
      cliente.medidas.cintura ||
      cliente.medidas.cadera);

  return (
    <div
      onClick={() => onOpenModal(cliente)}
      className="group relative bg-white rounded-2xl border border-atelier-200/80 p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-atelier-400 active:scale-[0.99] transition-all duration-200 cursor-pointer flex flex-col justify-between"
    >
      <div>
        {/* Top bar: Avatar, name, orders count */}
        <div className="flex items-start justify-between gap-2.5 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-atelier-100 border border-atelier-200 text-atelier-800 flex items-center justify-center font-serif font-bold text-sm sm:text-base group-hover:bg-atelier-900 group-hover:text-amber-100 transition-colors shrink-0">
              {initials || <User className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-sm sm:text-base text-atelier-950 group-hover:text-atelier-700 transition-colors truncate">
                {cliente.nombre}
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-atelier-500 mt-0.5">
                <Phone className="w-3 h-3 text-atelier-400 shrink-0" />
                <span className="truncate">{cliente.telefono}</span>
              </div>
            </div>
          </div>

          {/* Pedidos badge */}
          <div className="shrink-0">
            {Number(cliente.pedidos_activos || 0) > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                <ShoppingBag className="w-3 h-3 shrink-0" />
                <span>{cliente.pedidos_activos} en taller</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200 whitespace-nowrap">
                <span>{cliente.total_pedidos || 0} pedidos</span>
              </span>
            )}
          </div>
        </div>

        {/* Medidas snippet */}
        <div className="mt-3 sm:mt-4 pt-3 border-t border-atelier-100 bg-atelier-50/50 rounded-xl p-2.5 sm:p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-atelier-700 mb-2">
            <Ruler className="w-3.5 h-3.5 text-atelier-500 shrink-0" />
            <span>Medidas Clave (cm)</span>
          </div>
          {hasMeasurements ? (
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
              <div className="bg-white rounded-lg py-1.5 px-1 border border-atelier-200/60 shadow-xs">
                <span className="block text-[10px] text-atelier-500 uppercase font-medium truncate">
                  Busto
                </span>
                <span className="text-xs sm:text-sm font-bold text-atelier-900">
                  {cliente.medidas.busto ? `${cliente.medidas.busto}` : "-"}
                </span>
              </div>
              <div className="bg-white rounded-lg py-1.5 px-1 border border-atelier-200/60 shadow-xs">
                <span className="block text-[10px] text-atelier-500 uppercase font-medium truncate">
                  Cintura
                </span>
                <span className="text-xs sm:text-sm font-bold text-atelier-900">
                  {cliente.medidas.cintura ? `${cliente.medidas.cintura}` : "-"}
                </span>
              </div>
              <div className="bg-white rounded-lg py-1.5 px-1 border border-atelier-200/60 shadow-xs">
                <span className="block text-[10px] text-atelier-500 uppercase font-medium truncate">
                  Cadera
                </span>
                <span className="text-xs sm:text-sm font-bold text-atelier-900">
                  {cliente.medidas.cadera ? `${cliente.medidas.cadera}` : "-"}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-atelier-400 italic py-1">
              Sin medidas registradas aún
            </p>
          )}
        </div>

        {/* Client notes snippet if any */}
        {cliente.notas && (
          <p className="mt-3 text-xs text-atelier-600 line-clamp-2 italic">
            &ldquo;{cliente.notas}&rdquo;
          </p>
        )}
      </div>

      {/* Card bottom action */}
      <div className="mt-3 sm:mt-4 pt-2 flex items-center justify-between text-xs font-medium text-atelier-600 group-hover:text-atelier-900">
        <span>Ver ficha completa</span>
        <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
      </div>
    </div>
  );
}
