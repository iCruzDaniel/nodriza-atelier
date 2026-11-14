"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleDollarSign,
  Plus,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { WorkspaceTopbar } from "@/components/WorkspaceTopbar";
import { MovimientoFinanciero, ResumenFinanciero } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getCsrfToken } from "@/lib/csrf";

const expenseCategories = [
  { value: "mantenimiento", label: "Mantenimiento" },
  { value: "trabajo_externo", label: "Trabajos externos" },
  { value: "telas", label: "Compra de telas" },
  { value: "nomina", label: "Nómina" },
  { value: "otro", label: "Otro" },
];

const categoryLabels: Record<string, string> = {
  abono_pedido: "Abono de pedido",
  ...Object.fromEntries(expenseCategories.map(({ value, label }) => [value, label])),
};

function getLocalDate() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function FinancieraPage() {
  const [resumen, setResumen] = useState<ResumenFinanciero | null>(null);
  const [movimientos, setMovimientos] = useState<MovimientoFinanciero[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [categoria, setCategoria] = useState("mantenimiento");
  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState(getLocalDate);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryResponse, movementsResponse] = await Promise.all([
        fetch("/api/financiera"),
        fetch("/api/financiera/movimientos"),
      ]);
      if (!summaryResponse.ok || !movementsResponse.ok) {
        throw new Error("No se pudieron cargar los movimientos financieros.");
      }
      const [summaryData, movementData] = await Promise.all([
        summaryResponse.json(),
        movementsResponse.json(),
      ]);
      setResumen(summaryData);
      setMovimientos(movementData);
    } catch (requestError) {
      console.error("Error fetching financial movements:", requestError);
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Error al cargar los movimientos."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateExpense = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/financiera/movimientos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": getCsrfToken(),
        },
        body: JSON.stringify({
          categoria,
          concepto,
          monto: Number(monto),
          fecha,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "No se pudo registrar el egreso.");
      }
      setConcepto("");
      setMonto("");
      setFecha(getLocalDate());
      setShowForm(false);
      setSuccess("Egreso registrado correctamente.");
      await fetchData();
    } catch (requestError) {
      console.error("Error creating financial expense:", requestError);
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Error al registrar el egreso."
      );
    } finally {
      setSaving(false);
    }
  };

  const summaryCards = [
    {
      label: "Ingresos",
      value: resumen?.totalIngresos ?? 0,
      icon: ArrowDownLeft,
      color: "text-emerald-800",
      background: "bg-emerald-50",
    },
    {
      label: "Egresos",
      value: resumen?.totalEgresos ?? 0,
      icon: ArrowUpRight,
      color: "text-rose-800",
      background: "bg-rose-50",
    },
    {
      label: "Balance neto",
      value: resumen?.balance ?? 0,
      icon: Wallet,
      color: "text-atelier-950",
      background: "bg-atelier-100",
    },
    {
      label: "Por cobrar de pedidos",
      value: resumen?.totalPendiente ?? 0,
      icon: CircleDollarSign,
      color: "text-amber-800",
      background: "bg-amber-50",
    },
  ];

  return (
    <div className="min-h-full">
      <WorkspaceTopbar
        title="Financiera"
        subtitle="Control de ingresos, egresos y balance del taller."
        badge="Ingresos y Egresos"
        icon={CircleDollarSign}
      />

      <main className="mx-auto w-full max-w-7xl space-y-5 px-3.5 py-5 sm:px-6 lg:px-8">
        <section
          aria-label="Resumen financiero"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.label}
                className="rounded-2xl border border-atelier-200/80 bg-white p-3.5 shadow-xs sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold text-atelier-600 sm:text-sm">
                    {card.label}
                  </h2>
                  <span className={`rounded-lg p-2 ${card.background} ${card.color}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className={`mt-3 truncate font-serif text-lg font-bold sm:text-2xl ${card.color}`}>
                  {loading && !resumen ? "—" : formatCurrency(card.value)}
                </p>
              </article>
            );
          })}
        </section>

        <section className="overflow-hidden rounded-2xl border border-atelier-200/80 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-atelier-100 px-4 py-4 sm:px-5">
            <div>
              <h2 className="font-serif text-lg font-bold text-atelier-950">
                Movimientos
              </h2>
              <p className="mt-0.5 text-xs text-atelier-500">
                Los abonos de pedidos se registran automáticamente como ingresos.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchData}
                disabled={loading}
                title="Actualizar movimientos"
                className="rounded-xl p-2 text-atelier-600 transition-colors hover:bg-atelier-100 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm((open) => !open);
                  setError("");
                  setSuccess("");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-atelier-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-atelier-800"
              >
                <Plus className="h-4 w-4" />
                Registrar egreso
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="mx-4 mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800 sm:mx-5">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="mx-4 mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 sm:mx-5">
              {success}
            </p>
          )}

          {showForm && (
            <form
              onSubmit={handleCreateExpense}
              className="grid gap-3 border-b border-atelier-100 bg-atelier-50/60 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4"
            >
              <label className="space-y-1 text-xs font-semibold text-atelier-700">
                Categoría
                <select
                  value={categoria}
                  onChange={(event) => setCategoria(event.target.value)}
                  className="w-full rounded-xl border border-atelier-300 bg-white px-3 py-2.5 text-sm font-normal text-atelier-900 focus:outline-none focus:ring-2 focus:ring-atelier-500"
                >
                  {expenseCategories.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold text-atelier-700 lg:col-span-1">
                Concepto
                <input
                  required
                  maxLength={200}
                  value={concepto}
                  onChange={(event) => setConcepto(event.target.value)}
                  placeholder="Ej. Compra de forro"
                  className="w-full rounded-xl border border-atelier-300 bg-white px-3 py-2.5 text-sm font-normal text-atelier-900 focus:outline-none focus:ring-2 focus:ring-atelier-500"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-atelier-700">
                Importe (€)
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={monto}
                  onChange={(event) => setMonto(event.target.value)}
                  className="w-full rounded-xl border border-atelier-300 bg-white px-3 py-2.5 text-sm font-normal text-atelier-900 focus:outline-none focus:ring-2 focus:ring-atelier-500"
                />
              </label>
              <div className="flex items-end gap-2">
                <label className="min-w-0 flex-1 space-y-1 text-xs font-semibold text-atelier-700">
                  Fecha
                  <input
                    required
                    type="date"
                    value={fecha}
                    onChange={(event) => setFecha(event.target.value)}
                    className="w-full rounded-xl border border-atelier-300 bg-white px-3 py-2.5 text-sm font-normal text-atelier-900 focus:outline-none focus:ring-2 focus:ring-atelier-500"
                  />
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="shrink-0 rounded-xl bg-atelier-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-atelier-800 disabled:opacity-50"
                >
                  {saving ? "Guardando…" : "Guardar"}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-atelier-50 text-[11px] uppercase tracking-wide text-atelier-500">
                <tr>
                  <th className="px-4 py-3 font-semibold sm:px-5">Fecha</th>
                  <th className="px-4 py-3 font-semibold">Movimiento</th>
                  <th className="px-4 py-3 font-semibold">Categoría</th>
                  <th className="px-4 py-3 text-right font-semibold sm:px-5">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-atelier-100">
                {movimientos.map((movement) => {
                  const isIncome = movement.tipo === "ingreso";
                  return (
                    <tr key={movement.id} className="text-atelier-800">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-atelier-500 sm:px-5">
                        {formatDate(movement.fecha)}
                      </td>
                      <td className="max-w-[360px] px-4 py-3">
                        <div className="truncate text-sm font-medium">{movement.concepto}</div>
                        {movement.pedido_titulo && (
                          <div className="mt-0.5 truncate text-xs text-atelier-500">
                            Pedido: {movement.pedido_titulo}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-atelier-600">
                        {categoryLabels[movement.categoria] || movement.categoria}
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold sm:px-5 ${isIncome ? "text-emerald-800" : "text-rose-800"}`}>
                        {isIncome ? "+" : "−"}{formatCurrency(movement.monto)}
                      </td>
                    </tr>
                  );
                })}
                {!loading && movimientos.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-sm text-atelier-500">
                      Aún no hay movimientos financieros registrados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="border-t border-atelier-100 px-4 py-3 text-[11px] text-atelier-400 sm:px-5">
            Se muestran los 200 movimientos más recientes.
          </p>
        </section>
      </main>
    </div>
  );
}
