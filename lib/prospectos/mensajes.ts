import "server-only";

import { etiquetaRubro } from "./rubros";
import type { Prospecto } from "./types";

/**
 * Generador del mensaje de contacto para un prospecto. Separado de
 * lib/ai.ts (que es el motor de "Nuevo análisis") a propósito: son prompts
 * y formas de salida distintas — este devuelve texto plano, no JSON.
 *
 * Usa Groq, igual que lib/ai.ts. Ver el comentario de ese archivo para el
 * porqué (inferencia gratuita en vez de un proveedor pago).
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODELO = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";

const INSTRUCCIONES = `Escribís mensajes de primer contacto para ZEK.WEBS, un estudio argentino de diseño y desarrollo de páginas web a medida, ofreciéndole una web al negocio.

Reglas que no se negocian:

1. No inventes NADA que no esté en la ficha del negocio. Si no sabés algo (seguidores, antigüedad, sucursales, cómo le va), no lo menciones.
2. Español rioplatense, voseo (tenés, querés, sos). Nada de "líderes en soluciones digitales integrales" ni relleno corporativo.
3. Lo manda una persona a mano, uno por uno. Que suene como tal: corto, sin exclamaciones de más, sin sonar a spam.
4. Mencioná algo concreto y real del negocio (nombre, rubro, zona, o que no tiene sitio web si es el caso). No exageres resultados ni prometas posicionamiento.
5. Cerrá ofreciendo una propuesta o demo sin costo y sin compromiso, sin presionar.
6. No escribas asunto ni firma, ni corchetes con placeholders. Solo el cuerpo del mensaje, sin comillas ni markdown alrededor.

Si te piden un ajuste de estilo sobre un mensaje anterior, reescribilo aplicando ese ajuste, sin agregar datos nuevos que no estuvieran ya en la ficha o en el mensaje anterior.`;

function fichaDelNegocio(prospecto: Prospecto): string {
  const lineas: string[] = [
    `Nombre: ${prospecto.nombre}`,
    `Rubro: ${etiquetaRubro(prospecto.rubro)}`,
    `Zona: ${prospecto.zona ?? "no disponible"}`,
    `Sitio web: ${prospecto.sitioWeb ?? "NO TIENE"}`,
    `Instagram: ${prospecto.instagram ? `@${prospecto.instagram}` : "no encontrado"}`,
  ];

  if (prospecto.descripcion) lineas.push(`Descripción: ${prospecto.descripcion}`);
  if (prospecto.rating != null && prospecto.cantidadResenas != null) {
    lineas.push(`Google: ${prospecto.rating} estrellas sobre ${prospecto.cantidadResenas} reseñas`);
  }
  if (prospecto.auditoria && prospecto.auditoria.problemas.length > 0) {
    lineas.push(`Problemas detectados en su sitio actual: ${prospecto.auditoria.problemas.join("; ")}`);
  }

  return lineas.join("\n");
}

export function iaDeMensajesDisponible(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

export class ErrorMensaje extends Error {}

export async function generarMensajeContacto(
  prospecto: Prospecto,
  opciones: { ajusteEstilo?: string; mensajeActual?: string } = {},
): Promise<string> {
  const clave = process.env.GROQ_API_KEY?.trim();
  if (!clave) {
    throw new ErrorMensaje("Falta configurar GROQ_API_KEY en el servidor para generar mensajes.");
  }

  const partes: string[] = [`Ficha del negocio:\n\n${fichaDelNegocio(prospecto)}`];

  if (opciones.mensajeActual && opciones.ajusteEstilo) {
    partes.push(`Mensaje actual:\n\n${opciones.mensajeActual}`);
    partes.push(`Ajuste pedido: reescribilo ${opciones.ajusteEstilo}.`);
  } else {
    partes.push("Escribí el mensaje de contacto ofreciéndole una web.");
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${clave}`,
      },
      body: JSON.stringify({
        model: MODELO,
        temperature: 0.7,
        max_tokens: 600,
        messages: [
          { role: "system", content: INSTRUCCIONES },
          { role: "user", content: partes.join("\n\n") },
        ],
      }),
    });
  } catch (error) {
    const detalle = error instanceof Error ? error.message : "error desconocido";
    throw new ErrorMensaje(`No se pudo contactar a Groq (${detalle}).`);
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401) {
      throw new ErrorMensaje("Groq rechazó la API key. Revisá GROQ_API_KEY en .env.local.");
    }
    if (respuesta.status === 429) {
      throw new ErrorMensaje("Se alcanzó el límite gratuito de Groq por ahora. Esperá un momento y reintentá.");
    }
    throw new ErrorMensaje(`Groq respondió con error (HTTP ${respuesta.status}).`);
  }

  const datos = await respuesta.json();
  const contenido: string | undefined = datos?.choices?.[0]?.message?.content;

  if (!contenido) {
    throw new ErrorMensaje("La respuesta del modelo no trajo texto.");
  }

  return contenido.trim();
}
