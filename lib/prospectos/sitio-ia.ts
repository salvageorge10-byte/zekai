import "server-only";

import { urlFotoProspecto } from "./fotos";
import { PARES_TIPOGRAFICOS } from "./sitio-fuentes";
import { etiquetaRubro } from "./rubros";
import { urlInstagram } from "./social";
import { enlaceWhatsapp } from "./telefono";
import type { Investigacion, ModeloSitio, Prospecto, SeccionSitio } from "./types";

/**
 * Generador y editor de la web de un prospecto.
 *
 * Reglas que no se negocian, iguales en generación y edición:
 *  1. Solo datos reales de la ficha — nada inventado, ni testimonios de
 *     clientes ficticios, ni horarios ni direcciones que no estén.
 *  2. Como mucho UNA imagen real (la que ya encontró el analizador). Si no
 *     hay ninguna, nada de <img>: bloques de color o íconos en su lugar.
 *  3. La IA nunca decide paleta de "potencial" ni escribe el HTML del shell
 *     (nav, footer, animaciones) — eso es de sitio-render.ts, determinista.
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODELO = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";

export class ErrorSitio extends Error {}

function idAleatorio(): string {
  return Math.random().toString(36).slice(2, 10);
}

function listaFuentes(): string {
  return PARES_TIPOGRAFICOS.map((p) => `${p.id}=${p.personalidad.split(":")[0]}`).join(", ");
}

function fichaDelNegocio(prospecto: Prospecto, investigacion: Investigacion | null, notas: string | null): string {
  const lineas: string[] = [
    `Nombre: ${prospecto.nombre}`,
    `Rubro: ${etiquetaRubro(prospecto.rubro)}`,
    `Zona/dirección: ${prospecto.direccion ?? prospecto.zona ?? "no disponible"}`,
  ];

  if (prospecto.descripcion) lineas.push(`Descripción real (Google/OSM): ${prospecto.descripcion}`);
  if (prospecto.horarios) lineas.push(`Horarios reales: ${prospecto.horarios}`);
  if (prospecto.telefono) lineas.push(`Teléfono: ${prospecto.telefono}`);

  const wa = enlaceWhatsapp(prospecto.telefonoInternacional);
  if (wa) lineas.push(`Link de WhatsApp ya armado (usalo tal cual): ${wa}`);

  if (prospecto.instagram) {
    lineas.push(`Instagram: @${prospecto.instagram} — link ya armado: ${urlInstagram(prospecto.instagram)}`);
  }

  if (prospecto.rating != null && prospecto.cantidadResenas != null) {
    lineas.push(`Reseñas reales de Google: ${prospecto.rating} estrellas sobre ${prospecto.cantidadResenas} reseñas (mostrá el número, NO inventes texto de reseñas)`);
  }

  const foto = urlFotoProspecto(prospecto);
  lineas.push(foto ? `Imagen real disponible (usar como máximo una vez): ${foto}` : "Sin ninguna imagen real disponible: NO uses ninguna etiqueta <img>.");

  if (investigacion) {
    lineas.push(`Ángulo comercial sugerido: ${investigacion.oportunidad}`);
  }
  if (notas) lineas.push(`Notas del vendedor sobre este negocio: ${notas}`);

  return lineas.join("\n");
}

const FORMATO_GENERACION = `JSON exacto, sin texto extra ni markdown:
{"parTipografico":"id","paleta":{"fondo":"#hex","superficie":"#hex","texto":"#hex","textoSuave":"#hex","acento":"#hex","acentoTexto":"#hex"},"secciones":[{"id":"hero","tipo":"hero","titulo":null,"contenidoHtml":"..."}]}
"titulo": texto para el menú, o null si no va en el menú. "id": slug corto único.`;

function reglasComunes(): string {
  return `Diseñador web senior armando el sitio de UN negocio real para ZEK.WEBS. Reglas:
1. Solo datos de la ficha — nunca inventes testimonios, nombres, años de trayectoria ni nada que no esté ahí. Sin "Lorem ipsum" ni placeholders.
2. Imagen: si la ficha da una URL, usala UNA vez: <img class="zw-img" src="ESA_URL" alt="...">. Si no hay, cero <img>: usá color/tipografía/SVG inline.
3. HTML semántico. Clases disponibles: zw-container, zw-grid-2, zw-grid-3, zw-boton zw-boton-primario/secundario, zw-img. El shell ya pone nav/footer/padding de <section>, no los repitas. Podés sumar <style> con selectores propios si hace falta.
4. Paleta con personalidad real para el rubro, buen contraste texto/fondo y acentoTexto/acento.
5. Elegí el par tipográfico (id=estilo): ${listaFuentes()}.
6. Si hay link de WhatsApp/Instagram ya armado, usalo tal cual en el href.`;
}

async function llamarGroq(system: string, user: string, maxTokens: number): Promise<string> {
  const clave = process.env.GROQ_API_KEY?.trim();
  if (!clave) {
    throw new ErrorSitio("Falta configurar GROQ_API_KEY en el servidor para generar la web.");
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(GROQ_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${clave}` },
      body: JSON.stringify({
        model: MODELO,
        temperature: 0.7,
        max_tokens: maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
  } catch (error) {
    const detalle = error instanceof Error ? error.message : "error desconocido";
    throw new ErrorSitio(`No se pudo contactar a Groq (${detalle}).`);
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401) throw new ErrorSitio("Groq rechazó la API key. Revisá GROQ_API_KEY en .env.local.");
    if (respuesta.status === 429) throw new ErrorSitio("Se alcanzó el límite gratuito de Groq. Esperá un momento y reintentá.");
    const cuerpoError = await respuesta.text().catch(() => "");
    throw new ErrorSitio(`Groq respondió con error (HTTP ${respuesta.status}): ${cuerpoError.slice(0, 300)}`);
  }

  const datos = await respuesta.json();
  const contenido: string | undefined = datos?.choices?.[0]?.message?.content;
  if (!contenido) throw new ErrorSitio("La respuesta del modelo no trajo texto.");
  return contenido;
}

function parsearJson(texto: string): Record<string, unknown> {
  const limpio = texto.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  try {
    return JSON.parse(limpio) as Record<string, unknown>;
  } catch {
    throw new ErrorSitio("La respuesta del modelo no se pudo interpretar como JSON.");
  }
}

const HEX_VALIDO = /^#[0-9a-fA-F]{3,8}$/;

function validarPaleta(valor: unknown): ModeloSitio["paleta"] {
  const p = valor as Partial<ModeloSitio["paleta"]> | undefined;
  const claves = ["fondo", "superficie", "texto", "textoSuave", "acento", "acentoTexto"] as const;

  for (const clave of claves) {
    if (!p || typeof p[clave] !== "string" || !HEX_VALIDO.test(p[clave] as string)) {
      // Paleta de respaldo neutra si el modelo devolvió algo mal formado.
      return {
        fondo: "#0F1013",
        superficie: "#1A1C21",
        texto: "#F4F3F0",
        textoSuave: "#B7B5B0",
        acento: "#D97757",
        acentoTexto: "#0F1013",
      };
    }
  }
  return p as ModeloSitio["paleta"];
}

function validarSecciones(valor: unknown): SeccionSitio[] {
  if (!Array.isArray(valor) || valor.length === 0) {
    throw new ErrorSitio("El modelo no devolvió secciones.");
  }

  const vistos = new Set<string>();
  return valor.map((s, i) => {
    const seccion = s as Partial<SeccionSitio>;
    let id = typeof seccion.id === "string" && seccion.id.trim() ? seccion.id.trim() : `seccion-${i}`;
    id = id.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    while (vistos.has(id)) id = `${id}-${idAleatorio()}`;
    vistos.add(id);

    if (typeof seccion.contenidoHtml !== "string" || !seccion.contenidoHtml.trim()) {
      throw new ErrorSitio(`La sección "${id}" no trajo contenido.`);
    }

    return {
      id,
      tipo: typeof seccion.tipo === "string" && seccion.tipo.trim() ? seccion.tipo.trim() : "generica",
      titulo: typeof seccion.titulo === "string" && seccion.titulo.trim() ? seccion.titulo.trim() : null,
      contenidoHtml: seccion.contenidoHtml,
    };
  });
}

export async function generarSitio(
  prospecto: Prospecto,
  investigacion: Investigacion | null,
  notas: string | null,
): Promise<ModeloSitio> {
  const user =
    `Ficha real del negocio:\n\n${fichaDelNegocio(prospecto, investigacion, notas)}\n\n` +
    `Generá el sitio completo (entre 4 y 7 secciones, elegidas según lo que tiene sentido para este rubro y estos datos) siguiendo el formato pedido.\n\n${FORMATO_GENERACION}`;

  const contenido = await llamarGroq(reglasComunes(), user, 6200);
  const datos = parsearJson(contenido);

  const parTipografico = typeof datos.parTipografico === "string" ? datos.parTipografico : PARES_TIPOGRAFICOS[0].id;
  const ahora = new Date().toISOString();

  return {
    parPrimario: parTipografico,
    paleta: validarPaleta(datos.paleta),
    secciones: validarSecciones(datos.secciones),
    generadoEn: ahora,
    actualizadoEn: ahora,
  };
}

const FORMATO_EDICION = `Devolvé ÚNICAMENTE un objeto JSON válido, sin texto antes ni después, con esta forma:

{
  "respuesta": "1 frase corta confirmando qué cambiaste (para mostrar en el chat)",
  "paleta": { ... } opcional, solo si el pedido implica cambiar colores,
  "parTipografico": "id" opcional, solo si el pedido implica cambiar tipografía,
  "secciones": [
    { "id": "id-existente-o-nuevo", "tipo": "...", "titulo": "..." o null, "contenidoHtml": "..." }
  ],
  "eliminarSecciones": ["id1", "id2"] opcional, solo si el pedido es sacar secciones
}

En "secciones" poné SOLO las secciones nuevas o modificadas — nunca repitas las que no cambiaron. Si el pedido no aplica a ninguna sección (por ejemplo, solo cambiar la paleta), devolvé "secciones": [].`;

export interface ParcheSitio {
  respuesta: string;
  paleta?: ModeloSitio["paleta"];
  parTipografico?: string;
  secciones: SeccionSitio[];
  eliminarSecciones: string[];
}

export async function editarSitio(
  modelo: ModeloSitio,
  instruccion: string,
  prospecto: Prospecto,
): Promise<ParcheSitio> {
  const manifiesto = modelo.secciones
    .map((s) => `- id="${s.id}" tipo="${s.tipo}" titulo="${s.titulo ?? "(sin título en menú)"}"\n  HTML actual: ${s.contenidoHtml}`)
    .join("\n\n");

  const user =
    `Ficha real del negocio (para si hace falta un dato nuevo, ej. agregar una sección con datos que sí están acá):\n${fichaDelNegocio(prospecto, null, null)}\n\n` +
    `Paleta actual: ${JSON.stringify(modelo.paleta)}\nTipografía actual: ${modelo.parPrimario}\n\n` +
    `Secciones actuales del sitio:\n\n${manifiesto}\n\n` +
    `Pedido del usuario: "${instruccion}"\n\n` +
    `Aplicá SOLO lo que pide, tocando lo mínimo posible. ${FORMATO_EDICION}`;

  const contenido = await llamarGroq(reglasComunes(), user, 3000);
  const datos = parsearJson(contenido);

  const respuesta = typeof datos.respuesta === "string" && datos.respuesta.trim() ? datos.respuesta.trim() : "Listo, apliqué el cambio.";

  const secciones = Array.isArray(datos.secciones) && datos.secciones.length > 0 ? validarSecciones(datos.secciones) : [];

  const eliminarSecciones = Array.isArray(datos.eliminarSecciones)
    ? datos.eliminarSecciones.filter((x): x is string => typeof x === "string")
    : [];

  return {
    respuesta,
    paleta: datos.paleta ? validarPaleta(datos.paleta) : undefined,
    parTipografico: typeof datos.parTipografico === "string" ? datos.parTipografico : undefined,
    secciones,
    eliminarSecciones,
  };
}
