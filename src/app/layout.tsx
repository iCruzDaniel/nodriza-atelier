import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nodriza Atelier | Panel de Confección y Moda",
  description: "Panel de administración para pymes y emprendedores del diseño de modas y sastrería.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="h-dvh overflow-hidden bg-atelier-50 text-atelier-950 font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
