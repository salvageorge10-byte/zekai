import { NextResponse } from "next/server";
import { ErrorMensaje, generarMensajeContacto } from "@/lib/prospectos/mensajes";
import type { Prospecto } from "@/lib/prospectos/types";

/**
 * POST /api/prospect/message
 *
 * Genera (o regenera con un ajuste de estilo) el mensaje de contacto de un
 * prospecto. No envía nada a ninguna plataforma: el mensaje queda en la
 * interfaz para copiar y editar a mano.
 */

export const runtime = "nodejs";
export const maxDuration = 60;

interface CuerpoPeticion {
  prospecto?: Prospecto;
  ajusteEstilo?: string;
  mensajeActual?: string;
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
    const mensaje = await generarMensajeContacto(cuerpo.prospecto, {
      ajusteEstilo: cuerpo.ajusteEstilo,
      mensajeActual: cuerpo.mensajeActual,
    });
    return NextResponse.json({ mensaje });
  } catch (error) {
    if (error instanceof ErrorMensaje) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "No se pudo generar el mensaje." }, { status: 500 });
  }
}
