import { NextResponse } from "next/server";
import { analizarNegocio, ErrorAnalisis } from "@/lib/ai";
import type { NegocioInput } from "@/lib/types";

/**
 * POST /api/analyze
 *
 * Recibe los datos que el vendedor cargó a mano sobre un negocio y devuelve
 * las 7 salidas del análisis. No busca nada en Instagram ni en ningún otro
 * lado: solo trabaja con lo que llega en el body.
 */

export const runtime = "nodejs";
export const maxDuration = 90;

export async function POST(request: Request) {
  let cuerpo: { negocio?: NegocioInput };

  try {
    cuerpo = (await request.json()) as { negocio?: NegocioInput };
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es JSON válido." },
      { status: 400 },
    );
  }

  const negocio = cuerpo.negocio;

  if (!negocio?.nombre?.trim() || !negocio.tipoNegocio?.trim()) {
    return NextResponse.json(
      { error: "Faltan datos obligatorios: nombre y tipo de negocio." },
      { status: 400 },
    );
  }

  try {
    const resultado = await analizarNegocio(negocio);
    return NextResponse.json({ resultado });
  } catch (error) {
    if (error instanceof ErrorAnalisis) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "No se pudo generar el análisis." },
      { status: 500 },
    );
  }
}
