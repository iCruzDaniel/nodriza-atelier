"use client";

import { useEffect, useMemo, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { EventInput } from "@fullcalendar/core";
import esLocale from "@fullcalendar/core/locales/es";
import { CalendarDays, Plus } from "lucide-react";
import { WorkspaceTopbar } from "@/components/WorkspaceTopbar";
import { NewOrderModal } from "@/components/financiera/NewOrderModal";
import { OrderDetailModal } from "@/components/financiera/OrderDetailModal";
import { Pedido } from "@/lib/types";
import { ESTADO_CONFIG } from "@/lib/utils";

export default function CalendarioPage() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [selectedPedido, setSelectedPedido] = useState<Pedido | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [error, setError] = useState("");

  const loadCalendar = async () => {
    setLoading(true);
    setError("");
    try {
      const ordersResponse = await fetch("/api/pedidos");
      if (!ordersResponse.ok) throw new Error("No se pudieron cargar las entregas.");
      const ordersData = await ordersResponse.json();
      setPedidos(ordersData);
    } catch (requestError) {
      console.error("Error loading delivery calendar:", requestError);
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Error al cargar el calendario."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalendar();
  }, []);

  const events = useMemo<EventInput[]>(
    () =>
      pedidos
        .filter((pedido) => pedido.estado !== "cancelado")
        .map((pedido) => {
          const status = ESTADO_CONFIG[pedido.estado] ?? ESTADO_CONFIG.pendiente;
          const colors: Record<string, string> = {
            pendiente: "#a16207",
            en_confeccion: "#1d4ed8",
            prueba: "#7e22ce",
            terminado: "#047857",
            entregado: "#64748b",
            cancelado: "#be123c",
          };
          return {
            id: pedido.id,
            title: `${pedido.titulo} · ${pedido.cliente_nombre || "Cliente"}`,
            start: pedido.fecha_entrega,
            allDay: true,
            backgroundColor: colors[pedido.estado] || "#78350f",
            borderColor: colors[pedido.estado] || "#78350f",
            textColor: "#ffffff",
            extendedProps: { pedido, statusLabel: status.label },
          };
        }),
    [pedidos]
  );

  const openOrder = (pedido: Pedido) => {
    setSelectedPedido(pedido);
    setIsDetailOpen(true);
  };

  const handleOrderUpdated = (updated: Pedido) => {
    setPedidos((previous) =>
      previous.map((pedido) => (pedido.id === updated.id ? updated : pedido))
    );
    setSelectedPedido(updated);
  };

  const handleOrderDeleted = (id: string) => {
    setPedidos((previous) => previous.filter((pedido) => pedido.id !== id));
  };

  const handleOrderCreated = (created: Pedido) => {
    setPedidos((previous) => [created, ...previous]);
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <WorkspaceTopbar
        className="shrink-0"
        title="Calendario de Entregas"
        subtitle="Fechas comprometidas de los pedidos y avisos para el taller."
        badge="Agenda del Taller"
        icon={CalendarDays}
        actionLabel="Nuevo pedido"
        actionIcon={Plus}
        onAction={() => setIsNewOrderOpen(true)}
      />

      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col gap-2.5 px-2.5 py-2.5 sm:gap-3 sm:px-4 sm:py-3 lg:px-8">
        {error && (
          <p role="alert" className="shrink-0 rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}

        <section
          aria-label="Calendario mensual de entregas"
          className="calendar-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-atelier-200/80 bg-white p-2 shadow-xs sm:p-3 lg:p-4"
        >
          {loading ? (
            <div className="grid min-h-0 flex-1 grid-rows-[2rem_1fr] gap-3" aria-label="Cargando calendario">
              <div className="h-8 animate-pulse rounded-lg bg-atelier-100" />
              <div className="min-h-0 rounded-xl bg-atelier-50" />
            </div>
          ) : (
            <div className="min-h-0 flex-1">
              <FullCalendar
                plugins={[dayGridPlugin, interactionPlugin]}
                initialView="dayGridMonth"
                locale={esLocale}
                firstDay={1}
                height="100%"
                expandRows
                events={events}
                eventClick={(info) =>
                  openOrder(info.event.extendedProps.pedido as Pedido)
                }
                headerToolbar={{
                  left: "prev,next today",
                  center: "title",
                  right: "",
                }}
                buttonText={{ today: "Hoy" }}
                noEventsText="No hay entregas para este periodo"
                dayMaxEvents={3}
                moreLinkText={(count) => `+${count} más`}
                eventDisplay="block"
              />
            </div>
          )}
        </section>
      </main>

      <OrderDetailModal
        pedido={selectedPedido}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        onOrderUpdated={handleOrderUpdated}
        onOrderDeleted={handleOrderDeleted}
      />
      <NewOrderModal
        isOpen={isNewOrderOpen}
        onClose={() => setIsNewOrderOpen(false)}
        onOrderCreated={handleOrderCreated}
      />
    </div>
  );
}
