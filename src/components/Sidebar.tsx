"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Users, 
  CircleDollarSign, 
  Scissors, 
  CalendarDays,
  Ruler, 
  Database, 
  X, 
  ChevronRight,
  LogOut,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Capacitor } from "@capacitor/core";
import { useSidebar } from "@/context/SidebarContext";
import { getCsrfToken } from "@/lib/csrf";

export function Sidebar() {
  const pathname = usePathname();
  const { isOpen, setIsOpen } = useSidebar();
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "X-CSRF-Token": getCsrfToken() },
      });
      if (!response.ok) throw new Error("No se pudo cerrar la sesión.");
      if (Capacitor.isNativePlatform()) {
        window.history.replaceState(null, "", "/login");
        window.dispatchEvent(new PopStateEvent("popstate"));
      } else {
        window.location.assign("/login");
      }
    } catch (error) {
      console.error("Error closing admin session:", error);
      setLogoutError(
        error instanceof Error ? error.message : "Error al cerrar la sesión."
      );
    }
  };

  // Handle ESC key to close drawer on tablet/PC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, setIsOpen]);

  const links = [
    {
      name: "Clientes",
      href: "/clientes",
      icon: Users,
      description: "Fichas, medidas y contactos",
    },
    {
      name: "Pedidos",
      href: "/pedidos",
      icon: Scissors,
      description: "Encargos, entregas y abonos",
    },
    {
      name: "Calendario",
      href: "/calendario",
      icon: CalendarDays,
      description: "Fechas de entrega y avisos",
    },
    {
      name: "Financiera",
      href: "/financiera",
      icon: CircleDollarSign,
      description: "Ingresos, egresos y balance",
    },
  ];

  return (
    <>
      {/* Backdrop overlay for mobile/tablet drawer */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-50 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Navigation Drawer on Mobile/Tablet & Sticky Pinned Sidebar on PC */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-atelier-200 bg-white transition-transform duration-300 ease-in-out sm:w-80 lg:static lg:h-dvh lg:w-72 lg:max-w-none lg:shrink-0 lg:translate-x-0 ${
          isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Brand / Logo Header */}
        <div className="p-5 sm:p-6 border-b border-atelier-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-atelier-900 text-amber-100 flex items-center justify-center shadow-md shrink-0">
              <Scissors className="w-5 h-5 -rotate-45" />
            </div>
            <div>
              <h1 className="font-serif text-lg font-bold tracking-tight text-atelier-950 flex items-center gap-1.5">
                Nodriza Atelier
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse"></span>
              </h1>
              <p className="text-xs text-atelier-600 font-medium">
                Panel para Sastres & Costureras
              </p>
            </div>
          </div>

          {/* Close button inside mobile/tablet drawer */}
          <button
            onClick={() => setIsOpen(false)}
            className="lg:hidden p-2 rounded-xl text-atelier-400 hover:text-atelier-800 hover:bg-atelier-100 transition-colors"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 py-5 sm:py-6">
          <div className="px-3 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-atelier-400">
              Módulos Principales
            </span>
          </div>

          {links.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`group flex items-start gap-3 px-3.5 py-3 rounded-xl transition-all duration-200 ${
                  isActive
                    ? "bg-atelier-900 text-white shadow-md shadow-atelier-900/10 font-semibold"
                    : "text-atelier-800 hover:bg-atelier-50 hover:text-atelier-950"
                }`}
              >
                <div
                  className={`p-2 rounded-lg mt-0.5 transition-colors shrink-0 ${
                    isActive
                      ? "bg-white/15 text-amber-200"
                      : "bg-atelier-100 text-atelier-700 group-hover:bg-atelier-200"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold tracking-wide flex items-center justify-between">
                    <span>{item.name}</span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 transition-transform ${
                        isActive
                          ? "text-amber-200 translate-x-0.5"
                          : "text-atelier-400 opacity-0 group-hover:opacity-100"
                      }`}
                    />
                  </div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      isActive ? "text-atelier-200" : "text-atelier-500"
                    }`}
                  >
                    {item.description}
                  </div>
                </div>
              </Link>
            );
          })}

          {/* Quick info tip for tailors */}
          <div className="pt-4 sm:pt-6">
            <div className="p-3.5 sm:p-4 rounded-xl bg-atelier-50 border border-atelier-200/70">
              <div className="flex items-center gap-2 text-xs font-semibold text-atelier-900 mb-1">
                <Ruler className="w-3.5 h-3.5 text-atelier-600 shrink-0" />
                <span>Ficha de Medidas</span>
              </div>
              <p className="text-[11px] sm:text-xs text-atelier-600 leading-relaxed">
                Registra medidas anatómicas exactas para cada prenda y vincula los pedidos a cada cliente.
              </p>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-atelier-100 bg-atelier-50/50 p-4">
          <div className="mb-3 flex items-center justify-between text-xs text-atelier-600">
            <span className="flex items-center gap-1.5 font-medium">
              <Database className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>Turso DB / LibSQL</span>
            </span>
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
              Conectado
            </span>
          </div>
          <form onSubmit={handleLogout}>
            <button
              className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-atelier-700 transition-colors hover:bg-atelier-100 hover:text-atelier-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-atelier-700"
              type="submit"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Cerrar sesión
            </button>
          </form>
          {logoutError && (
            <p className="mt-2 text-xs text-red-800" role="alert">
              {logoutError}
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
