"use client";

import { useSidebar } from "@/context/SidebarContext";
import { DeliveryNotificationBell } from "@/components/DeliveryNotificationBell";
import { 
  Menu, 
  Calendar, 
  Database, 
  LucideIcon 
} from "lucide-react";
import React, { forwardRef, useState, useEffect, useRef } from "react";

interface WorkspaceTopbarProps {
  title: string;
  subtitle?: string;
  badge: string;
  icon: LucideIcon;
  actionLabel?: string;
  actionIcon?: LucideIcon;
  onAction?: () => void;
  className?: string;
  sticky?: boolean;
  compactScrollThreshold?: number;
  expandScrollThreshold?: number;
}

export const WorkspaceTopbar = forwardRef<HTMLElement, WorkspaceTopbarProps>(
  function WorkspaceTopbar(
    {
      title,
      subtitle,
      badge,
      icon: Icon,
      actionLabel,
      actionIcon: ActionIcon,
      onAction,
      className = "",
      sticky = true,
      compactScrollThreshold = 80,
      expandScrollThreshold = 16,
    },
    ref
  ) {
    const { toggle } = useSidebar();
    const [isScrolled, setIsScrolled] = useState(false);
    const isScrolledRef = useRef(false);

    useEffect(() => {
      const scrollContainer = document.querySelector<HTMLElement>(
        "[data-workspace-scroll]"
      );
      const handleScroll = () => {
        const scrollY = scrollContainer?.scrollTop ?? window.scrollY;
        const wasScrolled = isScrolledRef.current;
        const shouldBeScrolled = wasScrolled
          ? scrollY > expandScrollThreshold
          : scrollY > compactScrollThreshold;
        if (shouldBeScrolled === wasScrolled) return;

        isScrolledRef.current = shouldBeScrolled;
        setIsScrolled(shouldBeScrolled);
      };

      const target = scrollContainer ?? window;
      target.addEventListener("scroll", handleScroll, { passive: true });
      handleScroll();
      return () => target.removeEventListener("scroll", handleScroll);
    }, [compactScrollThreshold, expandScrollThreshold]);

    // Format date in Spanish (e.g. "mié, 11 nov")
    const [today, setToday] = useState("");

    useEffect(() => {
      setToday(
        new Intl.DateTimeFormat("es-ES", {
          weekday: "short",
          day: "numeric",
          month: "short",
        }).format(new Date())
      );
    }, []);

    return (
      <header
        ref={ref}
        className={`${sticky ? "sticky top-0" : ""} workspace-topbar z-30 w-full ${
          isScrolled
            ? "is-compact bg-white/95 border-b border-atelier-200/90 shadow-xs"
            : "bg-atelier-50/90 border-b border-atelier-200/50"
        } ${className}`}
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="topbar-content flex items-center justify-between gap-3">
            {/* Left: Mobile hamburger + Titles & Traceability */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              {/* Mobile hamburger menu toggle */}
              <button
                onClick={toggle}
                className="lg:hidden p-2 -ml-1 rounded-xl text-atelier-800 hover:bg-atelier-200/60 active:bg-atelier-200 transition-colors focus:outline-none focus:ring-2 focus:ring-atelier-400 shrink-0"
                aria-label="Abrir menú de navegación"
              >
                <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              <div className="min-w-0">
                {/* Traceability badge (module & view indicator) */}
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="p-1 rounded-md bg-atelier-200 text-atelier-800 shrink-0">
                    <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-atelier-600 truncate">
                    {badge}
                  </span>
                </div>

                {/* Main Page Title */}
                <h1 className="topbar-title truncate font-serif font-bold text-atelier-950">
                  {title}
                </h1>

                {/* Subtitle (smoothly collapses when scrolling down) */}
                {subtitle && (
                  <div className="topbar-subtitle overflow-hidden">
                    <p className="text-[11px] sm:text-xs text-atelier-600 truncate">
                      {subtitle}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Calendar + Turso DB indicator + Action Button */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Calendar Integration */}
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-atelier-200/80 text-xs font-medium text-atelier-700 shadow-2xs capitalize">
                <Calendar className="w-3.5 h-3.5 text-atelier-500" />
                <span className="min-w-[6.5rem] text-center">{today || "\u00a0"}</span>
              </div>

              {/* Turso DB Status Badge */}
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-800 shadow-2xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                </span>
                <span className="font-semibold">Turso DB</span>
              </div>

              <DeliveryNotificationBell />

              {/* Main Action Button */}
              {actionLabel && onAction && (
                <button
                  onClick={onAction}
                  className="topbar-action inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-atelier-900 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-atelier-900/10 transition-colors hover:bg-atelier-800 active:scale-98 sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  {ActionIcon && <ActionIcon className="w-4 h-4 shrink-0" />}
                  <span className="hidden xs:inline">{actionLabel}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>
    );
  }
);
