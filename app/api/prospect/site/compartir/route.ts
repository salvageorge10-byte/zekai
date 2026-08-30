import { randomUUID } from "node:crypto";
import { mkdir, readdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import type { ModeloSitio } from "@/lib/prospectos/types";

/**
 * POST /api/prospect/site/compartir
 *
 * Guarda una foto (snapshot) del sitio como JSON en disco y devuelve un id.
 * Cualquiera en tu misma red (mientras este servidor esté corriendo) puede
 * abrir /api/prospect/site/compartir/<id> y ver ese snapshot — no cambia si
 * después seguís editando el sitio. No es un link de internet: es la forma
 * más honesta de "compartir" sin depender de un hosting externo que no
 * configuramos.
 */

export const runtime = "nodejs";

const CARPETA = path.join(process.cwd(), ".sitios-compartidos");
const LIMITE_GUARDADOS = 200;

interface CuerpoPeticion {
  modelo?: ModeloSitio;
  nombreNegocio?: string;
}

async function limpiarViejos(): Promise<void> {
  try {
    const archivos = await readdir(CARPETA);
    if (archivos.length <= LIMITE_GUARDADOS) return;

    const conFecha = await Promise.all(
      archivos.map(async (nombre) => {
        const ruta = path.join(CARPETA, nombre);
        const info = await stat(ruta);
        return { ruta, mtime: info.mtimeMs };
      }),
    );
    conFecha.sort((a, b) => a.mtime - b.mtime);

    const sobrantes = conFecha.slice(0, conFecha.length - LIMITE_GUARDADOS);
    await Promise.all(sobrantes.map((a) => unlink(a.ruta).catch(() => {})));
  } catch {
    // No es crítico: si falla la limpieza, seguimos igual.
  }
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

  const id = randomUUID().slice(0, 8);

  try {
    await mkdir(CARPETA, { recursive: true });
    await writeFile(
      path.join(CARPETA, `${id}.json`),
      JSON.stringify({ modelo: cuerpo.modelo, nombreNegocio: cuerpo.nombreNegocio }),
      "utf-8",
    );
    await limpiarViejos();
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el snapshot para compartir." }, { status: 500 });
  }

  const origen = new URL(request.url).origin;
  return NextResponse.json({ id, url: `${origen}/api/prospect/site/compartir/${id}` });
}
