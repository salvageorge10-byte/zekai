import { NextResponse } from "next/server";

/**
 * GET /api/prospect/photo?ref=<resource name de Google Places>
 *
 * Proxy de la Places Photo Media API: la key de Google nunca llega al
 * navegador. Sin GOOGLE_MAPS_API_KEY esta ruta no sirve nada — no hay
 * fallback con una imagen inventada.
 */

export const runtime = "nodejs";

export async function GET(request: Request) {
  const clave = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!clave) {
    return NextResponse.json({ error: "Google Places no está configurado." }, { status: 404 });
  }

  const ref = new URL(request.url).searchParams.get("ref");
  if (!ref || !ref.startsWith("places/")) {
    return NextResponse.json({ error: "Referencia de foto inválida." }, { status: 400 });
  }

  const url = `https://places.googleapis.com/v1/${ref}/media?maxWidthPx=480&key=${clave}`;

  let respuesta: Response;
  try {
    respuesta = await fetch(url, { redirect: "follow" });
  } catch {
    return NextResponse.json({ error: "No se pudo obtener la foto." }, { status: 502 });
  }

  if (!respuesta.ok || !respuesta.body) {
    return NextResponse.json({ error: "Google Places no devolvió la foto." }, { status: 502 });
  }

  return new NextResponse(respuesta.body, {
    headers: {
      "Content-Type": respuesta.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
