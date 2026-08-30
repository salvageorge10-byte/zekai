import { NextResponse } from "next/server";
import { renderizarSitio } from "@/lib/prospectos/sitio-render";
import type { ModeloSitio } from "@/lib/prospectos/types";

/**
 * POST /api/prospect/site/exportar
 *
 * Devuelve un único archivo HTML autocontenido: mismo render determinista
 * de siempre, pero con cada <img> convertida a base64 embebido, para que el
 * archivo funcione solo (Vercel, o abrirlo directo) sin depender de que
 * este servidor siga corriendo ni de que el sitio del negocio siga online.
 */

export const runtime = "nodejs";
export const maxDuration = 60;

const TOPE_IMAGEN_BYTES = 6_000_000;

interface CuerpoPeticion {
  modelo?: ModeloSitio;
  nombreNegocio?: string;
}

async function inlinearImagenes(html: string, origen: string): Promise<string> {
  const srcs = new Set<string>();
  for (const match of html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
    srcs.add(match[1]);
  }

  let resultado = html;

  for (const src of srcs) {
    if (src.startsWith("data:")) continue;

    const url = src.startsWith("http") ? src : new URL(src, origen).toString();

    try {
      const respuesta = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (!respuesta.ok) continue;

      const tipo = respuesta.headers.get("content-type") ?? "image/jpeg";
      if (!tipo.startsWith("image/")) continue;

      const buffer = await respuesta.arrayBuffer();
      if (buffer.byteLength > TOPE_IMAGEN_BYTES) continue;

      const base64 = Buffer.from(buffer).toString("base64");
      const dataUri = `data:${tipo};base64,${base64}`;
      resultado = resultado.split(`"${src}"`).join(`"${dataUri}"`);
    } catch {
      // Si una imagen puntual falla, dejamos su URL original en vez de romper la exportación entera.
    }
  }

  return resultado;
}

function nombreArchivo(nombreNegocio: string): string {
  const slug = nombreNegocio
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${slug || "sitio"}.html`;
}

export async function POST(request: Request) {
  let cuerpo: CuerpoPeticion;
  try {
    cuerpo = (await request.json()) as CuerpoPeticion;
  } catch {
    return NextResponse.json({ error: "El cuerpo de la petición no es JSON válido." }, { status: 400 });
  }

  if (!cuerpo.modelo || !cuerpo.nombreNegocio) {
    return NextResponse.json({ error: "Falta el modelo del sitio o el nombre del negocio." }, { status: 400 });
  }

  const origen = new URL(request.url).origin;
  const htmlBase = renderizarSitio(cuerpo.modelo, { nombreNegocio: cuerpo.nombreNegocio });
  const htmlFinal = await inlinearImagenes(htmlBase, origen);

  return new NextResponse(htmlFinal, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombreArchivo(cuerpo.nombreNegocio)}"`,
    },
  });
}
