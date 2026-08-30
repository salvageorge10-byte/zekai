import { NextResponse } from "next/server";
import { enLotes } from "@/lib/prospectos/fetch-con-limite";
import { buscarNegocios, ErrorProveedor } from "@/lib/prospectos/providers";
import { calcularScore } from "@/lib/prospectos/scoring";
import { auditarSitio } from "@/lib/prospectos/site-audit";
import type {
  AuditoriaSitio,
  ParametrosBusquedaProspectos,
  Prospecto,
  RespuestaBusquedaProspectos,
} from "@/lib/prospectos/types";

/**
 * POST /api/prospect/search
 *
 * Pipeline: provider (Google Places u OpenStreetMap) → auditoría del sitio
 * → extracción de Instagram publicado en el sitio → scoring determinista.
 * Las API keys nunca salen del servidor.
 */

export const runtime = "nodejs";
export const maxDuration = 180;

const CANTIDAD_MINIMA = 1;
const CANTIDAD_MAXIMA = 60;
const LOTE_AUDITORIA = 8;

/**
 * Instagram es una minoría (solo se detecta cuando el propio negocio lo
 * enlaza desde su sitio o lo cargó en OpenStreetMap), así que exigirlo solo
 * a él dejaba casi todas las búsquedas vacías. Un teléfono (para WhatsApp)
 * es mucho más común vía Google Places. Se exige tener AL MENOS UNO de los
 * dos canales de contacto directo — nunca ninguno.
 *
 * Para compensar lo que igual se descarta, se traen varias veces más
 * candidatos de los pedidos. Tope duro para no reventar la cuota de Google
 * Places ni el tiempo de auditoría.
 */
const FACTOR_SOBREBUSQUEDA = 3;
const TOPE_BUSQUEDA_CRUDA = 90;

function tieneContactoDirecto(p: Pick<Prospecto, "instagram" | "telefono">): boolean {
  return Boolean(p.instagram || p.telefono);
}

interface CuerpoPeticion {
  rubro?: unknown;
  ubicacion?: unknown;
  cantidad?: unknown;
}

function validar(
  cuerpo: CuerpoPeticion,
): { ok: true; parametros: ParametrosBusquedaProspectos } | { ok: false; error: string } {
  const rubro = typeof cuerpo.rubro === "string" ? cuerpo.rubro.trim() : "";
  const ubicacion = typeof cuerpo.ubicacion === "string" ? cuerpo.ubicacion.trim() : "";

  if (!rubro) return { ok: false, error: "Falta indicar el rubro." };
  if (!ubicacion) return { ok: false, error: "Falta indicar la ciudad o zona." };
  if (rubro.length > 80 || ubicacion.length > 120) {
    return { ok: false, error: "El rubro o la ubicación son demasiado largos." };
  }

  const cantidadCruda = Number(cuerpo.cantidad);
  const cantidad = Number.isFinite(cantidadCruda)
    ? Math.min(CANTIDAD_MAXIMA, Math.max(CANTIDAD_MINIMA, Math.trunc(cantidadCruda)))
    : 20;

  return { ok: true, parametros: { rubro, ubicacion, cantidad } };
}

export async function POST(request: Request) {
  let cuerpo: CuerpoPeticion;
  try {
    cuerpo = (await request.json()) as CuerpoPeticion;
  } catch {
    return NextResponse.json({ error: "El cuerpo de la petición no es JSON válido." }, { status: 400 });
  }

  const validacion = validar(cuerpo);
  if (!validacion.ok) {
    return NextResponse.json({ error: validacion.error }, { status: 400 });
  }

  const { parametros } = validacion;

  const parametrosBusqueda = {
    ...parametros,
    cantidad: Math.min(TOPE_BUSQUEDA_CRUDA, parametros.cantidad * FACTOR_SOBREBUSQUEDA),
  };

  let negocios;
  let fuente;
  const advertencias: string[] = [];

  try {
    const resultado = await buscarNegocios(parametrosBusqueda);
    negocios = resultado.negocios;
    fuente = resultado.fuente;
    advertencias.push(...resultado.advertencias);
  } catch (error) {
    if (error instanceof ErrorProveedor) {
      return NextResponse.json(
        { error: error.message, sugerencia: error.sugerencia ?? null },
        { status: 502 },
      );
    }
    return NextResponse.json({ error: "Falló la búsqueda de negocios." }, { status: 500 });
  }

  if (negocios.length === 0) {
    const respuestaVacia: RespuestaBusquedaProspectos = {
      prospectos: [],
      fuente,
      advertencias: [
        ...advertencias,
        `No se encontraron negocios de "${parametros.rubro}" en "${parametros.ubicacion}".`,
      ],
      totalEncontrado: 0,
    };
    return NextResponse.json(respuestaVacia);
  }

  const buscadoEn = new Date().toISOString();

  const prospectos = await enLotes(negocios, LOTE_AUDITORIA, async (negocio): Promise<Prospecto> => {
    let auditoria: AuditoriaSitio | null = null;
    let instagram = negocio.instagram;
    let fotoUrl = negocio.fotoUrl;

    if (negocio.sitioWeb) {
      try {
        const resultado = await auditarSitio(negocio.sitioWeb);
        auditoria = resultado.auditoria;
        if (!instagram && resultado.instagram) instagram = resultado.instagram;
        if (!fotoUrl && resultado.imagenUrl) fotoUrl = resultado.imagenUrl;
      } catch {
        auditoria = null;
      }
    }

    const conDatos = { ...negocio, instagram, fotoUrl };

    return {
      ...conDatos,
      auditoria,
      scoring: calcularScore(conDatos, auditoria),
      buscadoEn,
    };
  });

  const totalAuditado = prospectos.length;
  const conContacto = prospectos.filter(tieneContactoDirecto);
  conContacto.sort((a, b) => b.scoring.puntaje - a.scoring.puntaje);
  const prospectosFinales = conContacto.slice(0, parametros.cantidad);

  advertencias.push(
    "Se muestran solo negocios con Instagram o teléfono/WhatsApp detectado: el resto, sin ningún canal de " +
      "contacto directo, quedó descartado. Instagram solo se detecta cuando el negocio lo enlaza desde su " +
      "propio sitio o lo cargó en OpenStreetMap — no existe API pública para buscar cuentas de terceros.",
  );

  if (prospectosFinales.length < parametros.cantidad) {
    advertencias.push(
      `Pediste ${parametros.cantidad} y solo aparecen ${prospectosFinales.length}: de ${totalAuditado} negocios ` +
        `auditados, esos fueron los únicos con Instagram o teléfono. Probá otra zona o rubro para ampliar el margen.`,
    );
  }

  const respuesta: RespuestaBusquedaProspectos = {
    prospectos: prospectosFinales,
    fuente,
    advertencias,
    totalEncontrado: prospectosFinales.length,
  };

  return NextResponse.json(respuesta);
}
