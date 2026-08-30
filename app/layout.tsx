import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

/* Tres tipografías con jerarquía clara: Familjen Grotesk para títulos
   (carácter técnico sin ser genérica), Hanken Grotesk para el cuerpo,
   IBM Plex Mono para datos, etiquetas y todo lo que se sienta "de máquina". */

const familjen = Familjen_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--fuente-display",
  display: "swap",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--fuente-body",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--fuente-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ZEK AI",
  description:
    "Herramienta interna de ZEK.WEBS para analizar negocios potenciales clientes y generar propuestas comerciales con IA.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body
        className={`${familjen.variable} ${hanken.variable} ${plexMono.variable}`}
      >
        {children}
      </body>
    </html>
  );
}
