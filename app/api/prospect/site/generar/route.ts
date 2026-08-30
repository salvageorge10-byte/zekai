import { NextResponse } from "next/server";
import { ErrorSitio, generarSitio } from "@/lib/prospectos/sitio-ia";
import type { Investigacion, Prospecto } from "@/lib/prospectos/types";

/**
 * POST /api/prospect/site/generar
 *
 * Genera el sitio completo UNA vez, a partir de los datos que el analizador
 * ya consiguió. No vuelve a investigar nada.
 */

export const runtime = "nodejs";
export const maxDuration = 90;

interface CuerpoPeticion {
  prospecto?: Prospecto;
  investigacion?: Investigacion | null;
  notas?: string | null;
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
    const modelo = await generarSitio(cuerpo.prospecto, cuerpo.investigacion ?? null, cuerpo.notas ?? null);
    return NextResponse.json({ modelo });
  } catch (error) {
    if (error instanceof ErrorSitio) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "No se pudo generar el sitio." }, { status: 500 });
  }
}
