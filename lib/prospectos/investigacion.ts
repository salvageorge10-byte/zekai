import "server-only";

import { etiquetaRubro } from "./rubros";
import type { Investigacion, Prospecto } from "./types";

/**
 * "¿Por qué debería contactarlo?" + "Oportunidad para Zek".
 *
 * Esto NO es una investigación real de Instagram, Facebook o redes: no hay
 * API pública para leer bio, actividad o engagement de cuentas ajenas, y acá
 * no se scrapea nada. Lo que hace esta función es tomar TODO lo que el
 * pipeline de Prospectar ya consiguió de fuentes reales (Google Places u
 * OpenStreetMap, auditoría real del sitio, Instagram solo si el negocio lo
 * publicó en su propia web) y pedirle a la IA que redacte razones concretas
 * a partir de esos datos — nunca que invente señales que no están.
 *
 * El nivel de potencial (alto/medio/bajo) no lo decide esto: viene de
 * scoring.ts, que es determinista. Acá solo se explica el "por qué".
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODELO = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";

const CLAVES_ESPERADAS = ["razones", "presenciaWeb", "oportunidad"] as const;

const FORMATO_SALIDA = `Devolvé ÚNICAMENTE un objeto JSON válido (sin texto antes ni después, sin markdown), con exactamente estas claves:

{
  "razones": ["string", "... entre 3 y 6 ítems: razones CONCRETAS para contactar a este negocio, cada una basada en un dato real de la ficha"],
  "presenciaWeb": "string, 2 a 3 frases: cómo está hoy su presencia web/digital según los datos reales (encontrada o no, en qué estado)",
  "oportunidad": "string, 2 a 3 frases: qué tipo de web le convendría a ESTE negocio puntual y por qué, en base a su rubro y lo que le falta"
}

Ningún valor puede quedar vacío.`;

const INSTRUCCIONES = `Sos un analista comercial de ZEK.WEBS, un estudio argentino de diseño y desarrollo de páginas web a medida. Tu trabajo es explicarle a un vendedor por qué vale la pena contactar a un negocio puntual para ofrecerle una web.

Reglas que no se negocian:

1. Usás EXCLUSIVAMENTE los datos de la ficha. Si un dato no está (sin Instagram detectado, sin reseñas, sin teléfono), no lo uses como si fuera positivo ni negativo — simplemente no lo menciones. Nunca afirmes cosas que no podés comprobar con la ficha: nada de "tiene comunidad activa", "publica seguido" o "buen engagement" salvo que la ficha realmente traiga esos datos (no los trae).
2. Cada razón tiene que estar anclada en un campo real: que no tenga sitio web, que el sitio tenga problemas concretos (los de la auditoría), que tenga buenas reseñas en Google, que tenga teléfono público, que el rubro se beneficie especialmente de una web, etc.
3. Español rioplatense, directo, sin relleno corporativo ("líderes en", "soluciones integrales"). Cada razón es una frase corta y específica a ESTE negocio, no una generalidad que serviría para cualquiera.
4. "presenciaWeb" describe la situación actual con los datos reales (auditoría del sitio si existe, o la ausencia de sitio).
5. "oportunidad" es específica al rubro y a lo que le falta: no repitas genéricamente "necesita una web", explicá para qué la necesita este negocio en particular (catálogo, reservas, turnos, mostrar trabajos, etc., según el rubro).

${FORMATO_SALIDA}`;

function fichaDelNegocio(prospecto: Prospecto): string {
  const lineas: string[] = [
    `Nombre: ${prospecto.nombre}`,
    `Rubro: ${etiquetaRubro(prospecto.rubro)}`,
    `Zona: ${prospecto.zona ?? "no disponible"}`,
    `Sitio web: ${prospecto.sitioWeb ?? "NO TIENE"}`,
    `Teléfono público: ${prospecto.telefono ?? "no disponible"}`,
    `Instagram: ${prospecto.instagram ? `@${prospecto.instagram} (detectado en su propio sitio web)` : "no encontrado"}`,
  ];

  if (prospecto.descripcion) lineas.push(`Descripción: ${prospecto.descripcion}`);
  if (prospecto.rating != null && prospecto.cantidadResenas != null) {
    lineas.push(`Google: ${prospecto.rating} estrellas sobre ${prospecto.cantidadResenas} reseñas`);
  }

  if (prospecto.auditoria) {
    if (prospecto.auditoria.problemas.length > 0) {
      lineas.push(`Problemas reales detectados en su sitio: ${prospecto.auditoria.problemas.join("; ")}`);
    } else if (prospecto.sitioWeb) {
      lineas.push("Su sitio actual responde bien, es HTTPS y está adaptado a celulares.");
    }
  }

  lineas.push(`Potencial ZEK calculado (determinista, 0-100): ${prospecto.scoring.puntaje} (${prospecto.scoring.nivel})`);
  lineas.push(
    `Motivos del puntaje: ${prospecto.scoring.factores
      .filter((f) => f.puntos > 0)
      .map((f) => f.etiqueta)
      .join("; ") || "ninguno con peso"}`,
  );

  return lineas.join("\n");
}

export class ErrorInvestigacion extends Error {}

export async function generarInvestigacion(prospecto: Prospecto): Promise<Investigacion> {
  const clave = process.env.GROQ_API_KEY?.trim();
  if (!clave) {
    throw new ErrorInvestigacion("Falta configurar GROQ_API_KEY en el servidor para investigar prospectos.");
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
        temperature: 0.5,
        max_tokens: 900,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: INSTRUCCIONES },
          {
            role: "user",
            content: `Ficha real del negocio:\n\n${fichaDelNegocio(prospecto)}\n\nGenerá la investigación siguiendo el formato pedido.`,
          },
        ],
      }),
    });
  } catch (error) {
    const detalle = error instanceof Error ? error.message : "error desconocido";
    throw new ErrorInvestigacion(`No se pudo contactar a Groq (${detalle}).`);
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401) {
      throw new ErrorInvestigacion("Groq rechazó la API key. Revisá GROQ_API_KEY en .env.local.");
    }
    if (respuesta.status === 429) {
      throw new ErrorInvestigacion("Se alcanzó el límite gratuito de Groq por ahora. Esperá un momento y reintentá.");
    }
    throw new ErrorInvestigacion(`Groq respondió con error (HTTP ${respuesta.status}).`);
  }

  const datos = await respuesta.json();
  const contenido: string | undefined = datos?.choices?.[0]?.message?.content;
  if (!contenido) {
    throw new ErrorInvestigacion("La respuesta del modelo no trajo texto.");
  }

  let parseado: Record<string, unknown>;
  try {
    const limpio = contenido.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
    parseado = JSON.parse(limpio) as Record<string, unknown>;
  } catch {
    throw new ErrorInvestigacion("La respuesta del modelo no se pudo interpretar.");
  }

  for (const clave of CLAVES_ESPERADAS) {
    if (!(clave in parseado)) {
      throw new ErrorInvestigacion(`La respuesta del modelo no incluyó "${clave}".`);
    }
  }

  const razones = parseado.razones;
  if (!Array.isArray(razones) || razones.length < 3 || razones.length > 6) {
    throw new ErrorInvestigacion('"razones" no tiene entre 3 y 6 elementos.');
  }

  return parseado as unknown as Investigacion;
}
