"use client";

import { ResumenFinanciero } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { 
  CircleDollarSign, 
  Clock, 
  TrendingUp, 
  Scissors 
} from "lucide-react";
import React, { forwardRef, useState, useEffect } from "react";

interface FinancialKPIsProps {
  resumen: ResumenFinanciero | null;
  loading: boolean;
  style?: React.CSSProperties;
  className?: string;
  compactScrollThreshold?: number;
  expandScrollThreshold?: number;
}

export const FinancialKPIs = forwardRef<HTMLDivElement, FinancialKPIsProps>(
  function FinancialKPIs(
    {
      resumen,
      loading,
      style,
      className = "",
      compactScrollThreshold = 20,
      expandScrollThreshold = compactScrollThreshold,
    },
    ref
  ) {
    const [isScrolled, setIsScrolled] = useState(false);
    const [manuallyExpanded, setManuallyExpanded] = useState(false);

    useEffect(() => {
      const handleScroll = () => {
        const scrollY = window.scrollY;
        setIsScrolled((wasScrolled) =>
          wasScrolled
            ? scrollY > expandScrollThreshold
            : scrollY > compactScrollThreshold
        );

        if (scrollY <= expandScrollThreshold) {
          setManuallyExpanded(false);
        }
      };

      window.addEventListener("scroll", handleScroll, { passive: true });
      handleScroll();
      return () => window.removeEventListener("scroll", handleScroll);
    }, [compactScrollThreshold, expandScrollThreshold]);

    const isCompact = isScrolled && !manuallyExpanded;

    const cards = [
      {
        title: "Facturación Total",
        shortTitle: "Facturado",
        value: resumen ? formatCurrency(resumen.totalFacturado) : "-",
        subtitle: `${resumen?.totalPedidos || 0} pedidos totales`,
        icon: CircleDollarSign,
        color: "text-atelier-950",
        bgIcon: "bg-atelier-100 text-atelier-800",
      },
      {
        title: "Total Cobrado",
        shortTitle: "Cobrado",
        value: resumen ? formatCurrency(resumen.totalCobrado) : "-",
        subtitle: "Ingresos en caja",
        icon: TrendingUp,
        color: "text-emerald-900",
        bgIcon: "bg-emerald-100 text-emerald-800",
      },
      {
        title: "Saldo por Cobrar",
        shortTitle: "Por Cobrar",
        value: resumen ? formatCurrency(resumen.totalPendiente) : "-",
        subtitle: "Cobros en entrega",
        icon: Clock,
        color: "text-amber-900",
        bgIcon: "bg-amber-100 text-amber-800",
      },
      {
        title: "En Taller",
        shortTitle: "En Taller",
        value: resumen ? String(resumen.pedidosActivos) : "-",
        subtitle: `${resumen?.pedidosTerminados || 0} listos para entrega`,
        icon: Scissors,
        color: "text-blue-900",
        bgIcon: "bg-blue-100 text-blue-800",
      },
    ];

    return (
      <div
        ref={ref}
        style={style}
        className={`transition-all duration-300 ease-in-out ${
          isCompact
            ? "bg-atelier-50/95 backdrop-blur-md py-1.5 px-2 rounded-2xl border border-atelier-200/80 shadow-xs"
            : "py-0"
        } ${className}`}
      >
        {/* Grid of Cards */}
        <div
          className={`grid grid-cols-2 lg:grid-cols-4 transition-all duration-300 ${
            isCompact ? "gap-1.5 sm:gap-2.5" : "gap-2.5 sm:gap-4"
          }`}
        >
          {cards.map((c, i) => {
            const Icon = c.icon;
            return (
              <div
                key={i}
                role={isCompact ? "button" : undefined}
                tabIndex={isCompact ? 0 : undefined}
                aria-label={isCompact ? `Mostrar detalle de ${c.title}` : undefined}
                onClick={isCompact ? () => setManuallyExpanded(true) : undefined}
                onKeyDown={
                  isCompact
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setManuallyExpanded(true);
                        }
                      }
                    : undefined
                }
                className={`bg-white rounded-xl sm:rounded-2xl border border-atelier-200/80 shadow-xs transition-all duration-300 ease-in-out ${
                  isCompact
                    ? "p-2 sm:py-2.5 sm:px-3.5 hover:border-atelier-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-atelier-500 flex items-center justify-between gap-2 cursor-pointer"
                    : "p-3.5 sm:p-5 hover:shadow-sm hover:border-atelier-300 flex flex-col justify-between"
                }`}
              >
                {isCompact ? (
                  /* Compact Mode: Number side by side with the title, and a clear, well-sized icon */
                  <>
                    <div className="flex items-baseline gap-1.5 min-w-0 truncate">
                      <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-atelier-500 shrink-0">
                        {c.shortTitle}:
                      </span>
                      {loading ? (
                        <div className="h-4 w-12 bg-atelier-100 rounded animate-pulse"></div>
                      ) : (
                        <span
                          className={`text-xs sm:text-sm md:text-base font-bold font-serif truncate ${c.color}`}
                        >
                          {c.value}
                        </span>
                      )}
                    </div>

                    {/* Icon: clear and visible (w-4 h-4) */}
                    <div className={`p-1.5 rounded-lg shrink-0 ${c.bgIcon}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </>
                ) : (
                  /* Expanded Mode: Normal full cards */
                  <>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-semibold uppercase tracking-wider text-atelier-500 truncate text-[10px] sm:text-xs mb-1">
                        {c.title}
                      </span>
                      <div className={`rounded-xl shrink-0 p-1.5 sm:p-2 ${c.bgIcon}`}>
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                    </div>

                    <div className="mt-1.5">
                      {loading ? (
                        <div className="bg-atelier-100 rounded-md w-2/3 animate-pulse h-6 sm:h-7 mb-1"></div>
                      ) : (
                        <div
                          className={`font-bold font-serif truncate text-base sm:text-xl lg:text-2xl ${c.color}`}
                        >
                          {c.value}
                        </div>
                      )}
                      <div className="text-[10px] sm:text-[11px] text-atelier-500 mt-0.5 truncate animate-in fade-in duration-200">
                        {c.subtitle}
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);
