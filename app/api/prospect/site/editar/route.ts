import { NextResponse } from "next/server";
import { editarSitio, ErrorSitio } from "@/lib/prospectos/sitio-ia";
import type { ModeloSitio, Prospecto } from "@/lib/prospectos/types";

/**
 * POST /api/prospect/site/editar
 *
 * Devuelve solo el PARCHE (secciones nuevas/modificadas + qué borrar), nunca
 * el sitio entero. El cliente lo aplica con aplicarParche() y guarda el
 * resultado — así una edición chica cuesta pocos tokens y no puede pisar
 * secciones que no pediste tocar.
 */

export const runtime = "nodejs";
export const maxDuration = 60;

interface CuerpoPeticion {
  modelo?: ModeloSitio;
  instruccion?: string;
  prospecto?: Prospecto;
}

export async function POST(request: Request) {
  let cuerpo: CuerpoPeticion;
  try {
    cuerpo = (await request.json()) as CuerpoPeticion;
  } catch {
    return NextResponse.json({ error: "El cuerpo de la petición no es JSON válido." }, { status: 400 });
  }

  const instruccion = cuerpo.instruccion?.trim();
  if (!cuerpo.modelo || !instruccion || !cuerpo.prospecto?.nombre) {
    return NextResponse.json({ error: "Falta el modelo del sitio, la instrucción o el prospecto." }, { status: 400 });
  }
  if (instruccion.length > 500) {
    return NextResponse.json({ error: "El pedido es demasiado largo." }, { status: 400 });
  }

  try {
    const parche = await editarSitio(cuerpo.modelo, instruccion, cuerpo.prospecto);
    return NextResponse.json({ parche });
  } catch (error) {
    if (error instanceof ErrorSitio) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "No se pudo aplicar el cambio." }, { status: 500 });
  }
}
