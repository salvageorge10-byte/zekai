import type { Prospecto } from "./types";

/**
 * Google Places primero (siempre confiable), después la og:image que el
 * propio sitio del negocio publicó para compartirse. Nunca una imagen de
 * stock: si no hay ninguna fuente real, el llamador debe usar un
 * placeholder (ícono de rubro), no esto. Compartida entre componentes de
 * cliente (insignias.tsx) y el generador de sitios (server-only).
 */
export function urlFotoProspecto(prospecto: Prospecto): string | null {
  if (prospecto.fotoRef) return `/api/prospect/photo?ref=${encodeURIComponent(prospecto.fotoRef)}`;
  if (prospecto.fotoUrl) return prospecto.fotoUrl;
  return null;
}
