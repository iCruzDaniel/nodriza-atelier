"use client";

import { Cliente } from "@/lib/types";
import { Phone, Ruler, ShoppingBag, ChevronRight, User } from "lucide-react";

interface ClientCardProps {
  cliente: Cliente;
  onOpenModal: (cliente: Cliente) => void;
}

export function ClientCard({ cliente, onOpenModal }: ClientCardProps) {
  const initials = cliente.nombre
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const totalOrders = cliente.total_pedidos ?? 0;
  const activeOrders = cliente.pedidos_activos ?? 0;
  const measurements = [
    { label: "Busto", value: cliente.medidas?.busto },
    { label: "Cintura", value: cliente.medidas?.cintura },
    { label: "Cadera", value: cliente.medidas?.cadera },
  ];
  const hasMeasurements = measurements.some(({ value }) => value != null);

  return (
    <article className="client-card group relative flex h-full flex-col rounded-xl border border-atelier-200 bg-white p-4 transition-[border-color,background-color] duration-200 hover:border-atelier-400 hover:bg-atelier-50/20 sm:p-5">
      <header className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-atelier-200 bg-atelier-100 font-serif text-sm font-bold text-atelier-800 transition-colors group-hover:bg-atelier-900 group-hover:text-amber-100">
          {initials || <User className="h-5 w-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-serif text-lg font-bold leading-tight text-atelier-950 transition-colors group-hover:text-atelier-700">
            {cliente.nombre}
          </h3>
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-atelier-600">
            <Phone className="h-3.5 w-3.5 shrink-0 text-atelier-500" />
            <span className="truncate">{cliente.telefono}</span>
          </div>
        </div>
      </header>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-y border-atelier-100 py-2.5">
        <p className="flex items-baseline gap-1.5 text-sm text-atelier-600">
          <span className="font-semibold tabular-nums text-atelier-950">
            {totalOrders}
          </span>
          <span>{totalOrders === 1 ? "pedido" : "pedidos"}</span>
        </p>
        {activeOrders > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800">
            <ShoppingBag className="h-3 w-3 shrink-0" />
            {activeOrders} en taller
          </span>
        )}
      </div>

      <section className="mt-3">
        <h4 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-atelier-600">
          <Ruler className="h-3.5 w-3.5 shrink-0 text-atelier-500" />
          Medidas clave
          <span className="font-normal text-atelier-500">(cm)</span>
        </h4>
        {hasMeasurements ? (
          <dl className="grid grid-cols-3 gap-2">
            {measurements.map(({ label, value }) => (
              <div
                key={label}
                className="min-w-0 border-s border-atelier-100 ps-2 first:border-s-0 first:ps-0"
              >
                <dt className="truncate text-[10px] text-atelier-500">
                  {label}
                </dt>
                <dd className="text-sm font-semibold tabular-nums text-atelier-900">
                  {value ?? "—"}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-xs italic text-atelier-500">
            Sin medidas registradas
          </p>
        )}
      </section>

      {cliente.notas && (
        <p className="client-card__notes mt-3 line-clamp-1 border-t border-atelier-100 pt-2 text-xs text-atelier-600">
          &ldquo;{cliente.notas}&rdquo;
        </p>
      )}

      <footer className="mt-auto flex items-center justify-between gap-2 border-t border-atelier-100 pt-3 text-xs font-medium text-atelier-600 transition-colors group-hover:text-atelier-900">
        <span>Abrir ficha</span>
        <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
      </footer>

      <button
        type="button"
        aria-label={`Abrir ficha de ${cliente.nombre}`}
        onClick={() => onOpenModal(cliente)}
        className="absolute inset-0 z-10 rounded-xl bg-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-atelier-700"
      />
    </article>
  );
}
