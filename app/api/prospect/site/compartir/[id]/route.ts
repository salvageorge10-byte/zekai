import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { renderizarSitio } from "@/lib/prospectos/sitio-render";
import type { ModeloSitio } from "@/lib/prospectos/types";

/**
 * GET /api/prospect/site/compartir/[id]
 *
 * Sirve el HTML de un snapshot guardado. Accesible desde cualquier
 * dispositivo en la misma red mientras este servidor esté corriendo.
 */

export const runtime = "nodejs";

const CARPETA = path.join(process.cwd(), ".sitios-compartidos");

function idValido(id: string): boolean {
  return /^[a-f0-9]{6,10}$/i.test(id);
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!idValido(id)) {
    return NextResponse.json({ error: "Id inválido." }, { status: 400 });
  }

  let contenido: string;
  try {
    contenido = await readFile(path.join(CARPETA, `${id}.json`), "utf-8");
  } catch {
    return NextResponse.json({ error: "Ese link ya no existe." }, { status: 404 });
  }

  const datos = JSON.parse(contenido) as { modelo: ModeloSitio; nombreNegocio: string };
  const html = renderizarSitio(datos.modelo, { nombreNegocio: datos.nombreNegocio });

  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
