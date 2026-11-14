"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { usePathname } from "next/navigation";

interface SidebarContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggle: () => void;
}

const SidebarContext = createContext<SidebarContextType>({
  isOpen: false,
  setIsOpen: () => {},
  toggle: () => {},
});

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  // Close drawer on path change
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Keep the workspace from moving behind the open navigation drawer.
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      const workspace = document.querySelector<HTMLElement>("[data-workspace-scroll]");
      const previousOverflowY = workspace?.style.overflowY;
      if (workspace) workspace.style.overflowY = "hidden";

      return () => {
        document.body.style.overflow = "";
        if (workspace) workspace.style.overflowY = previousOverflowY ?? "";
      };
    }

    document.body.style.overflow = "";
  }, [isOpen]);

  const toggle = () => setIsOpen((prev) => !prev);

  return (
    <SidebarContext.Provider value={{ isOpen, setIsOpen, toggle }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
}
