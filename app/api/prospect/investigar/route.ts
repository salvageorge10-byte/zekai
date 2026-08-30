import { NextResponse } from "next/server";
import { ErrorInvestigacion, generarInvestigacion } from "@/lib/prospectos/investigacion";
import type { Prospecto } from "@/lib/prospectos/types";

/**
 * POST /api/prospect/investigar
 *
 * Genera "¿Por qué debería contactarlo?", presencia web y oportunidad para
 * Zek, a partir de los datos reales ya recolectados del prospecto.
 */

export const runtime = "nodejs";
export const maxDuration = 60;

interface CuerpoPeticion {
  prospecto?: Prospecto;
}

export async function POST(request: Request) {
  let cuerpo: CuerpoPeticion;
  try {
    cuerpo = (await request.json()) as CuerpoPeticion;
  } catch {
    return NextResponse.json({ error: "El cuerpo de la petición no es JSON válido." }, { status: 400 });
  }

  if (!cuerpo.prospecto?.nombre) {
    return NextResponse.json({ error: "Falta el prospecto." }, { status: 400 });
  }

  try {
    const investigacion = await generarInvestigacion(cuerpo.prospecto);
    return NextResponse.json({ investigacion });
  } catch (error) {
    if (error instanceof ErrorInvestigacion) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "No se pudo generar la investigación." }, { status: 500 });
  }
}
