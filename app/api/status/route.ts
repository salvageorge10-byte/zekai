import { NextResponse } from "next/server";
import { iaDisponible } from "@/lib/ai";
import { googlePlacesDisponible } from "@/lib/prospectos/providers";

/**
 * GET /api/status
 *
 * Le dice a la interfaz qué servicios están configurados: la IA (Groq, para
 * Nuevo análisis y Prospectar) y Google Places (para Prospectar).
 */

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    ia: iaDisponible(),
    googlePlaces: googlePlacesDisponible(),
  });
}
