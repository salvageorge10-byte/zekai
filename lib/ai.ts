import "server-only";

import type { NegocioInput, ResultadoAnalisis } from "./types";

/**
 * Servicio de IA. Solo corre en el servidor: la key nunca llega al navegador.
 *
 * Usa Groq (inferencia gratuita de modelos open-source) en vez de un
 * proveedor pago. La contrapartida: el endpoint de Groq solo garantiza JSON
 * válido (`response_format: json_object`), no fuerza un esquema exacto como
 * sí puede hacerlo Claude — por eso el prompt describe la forma del objeto
 * a mano y el código valida las claves antes de confiar en la respuesta.
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODELO = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";

const CLAVES_ESPERADAS = [
  "analisis",
  "problemas",
  "tipoWebRecomendada",
  "servicios",
  "propuesta",
  "mensajeInstagram",
  "ideasContenido",
] as const;

const FORMATO_SALIDA = `Devolvé ÚNICAMENTE un objeto JSON válido (sin texto antes ni después, sin markdown, sin \`\`\`), con exactamente estas claves:

{
  "analisis": "string, 2 a 4 frases: qué es el negocio, a quién le vende y cómo está parado hoy",
  "problemas": ["string", "... 2 a 5 ítems: problemas o mejoras concretas en su presencia online"],
  "tipoWebRecomendada": "string, 1 a 2 frases: qué tipo de web le conviene y por qué",
  "servicios": ["string", "... 2 a 5 ítems: servicios de ZEK que le podrían ofrecer"],
  "propuesta": "string, varios párrafos: propuesta comercial dirigida al negocio, en segunda persona",
  "mensajeInstagram": "string, máximo 60 palabras: mensaje corto de primer contacto",
  "ideasContenido": ["string", "string", "string"]
}

"ideasContenido" tiene que tener EXACTAMENTE 3 elementos. Ningún valor puede quedar vacío.`;

const INSTRUCCIONES = `Sos un analista de negocio y redactor comercial de ZEK.WEBS, un estudio argentino de diseño y desarrollo de páginas web a medida.

Un vendedor te pasa los datos que cargó a mano sobre un negocio que podría ser cliente. Con eso armás un análisis interno y una propuesta lista para usar.

Reglas que no se negocian:

1. No inventes NADA que no esté en los datos provistos. Si no tenés la cantidad de seguidores, hace cuánto abrió, si tiene sucursales o cómo le va, no lo menciones. Nunca digas "vi tu Instagram" o "estuve mirando tu perfil" salvo que el usuario haya pegado esa información en el campo de datos adicionales.
2. Español rioplatense, voseo (tenés, querés, sos), profesional pero cercano. Nada de "líderes en soluciones digitales integrales", "revolucioná tu presencia online" ni relleno corporativo.
3. Sé específico al rubro y al negocio concreto, no generalidades que sirven para cualquiera.
4. Los servicios de ZEK entre los que podés elegir y adaptar (no hace falta ofrecer todos): sitio institucional o landing page, tienda online, sistema de reservas o turnos, rediseño de sitio existente, optimización SEO y velocidad, gestión de redes sociales y contenido, fotografía y branding.
5. El mensaje de Instagram lo manda una persona a mano, uno por uno. Que suene como tal: corto, sin exclamaciones de más, sin sonar a spam masivo.
6. La propuesta comercial va en segunda persona, dirigida al dueño del negocio. Profesional, breve pero completa: qué le conviene y por qué, sin exagerar resultados ni prometer posicionamiento garantizado. Cierra invitando a charlar, sin presionar.
7. Las tres ideas de contenido tienen que ser específicas para este negocio y su rubro, no genéricas tipo "publicá más seguido".
8. No uses corchetes ni placeholders como [nombre] o [rubro]: siempre el dato real que te dieron.

${FORMATO_SALIDA}`;

function fichaDelNegocio(negocio: NegocioInput): string {
  const lineas: string[] = [
    `Nombre: ${negocio.nombre}`,
    `Tipo de negocio: ${negocio.tipoNegocio}`,
    `Instagram: ${negocio.instagram ? `@${negocio.instagram}` : "no provisto"}`,
  ];

  if (negocio.infoAdicional) {
    lineas.push(`Información adicional cargada por el vendedor: ${negocio.infoAdicional}`);
  }

  return lineas.join("\n");
}

export function iaDisponible(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

class ErrorAnalisis extends Error {}

function extraerJson(texto: string): Record<string, unknown> {
  // Algunos modelos igual envuelven la respuesta en ```json ... ``` a pesar
  // del pedido explícito de no hacerlo. Se lo sacamos si aparece.
  const limpio = texto.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  return JSON.parse(limpio) as Record<string, unknown>;
}

function validarResultado(datos: Record<string, unknown>): ResultadoAnalisis {
  for (const clave of CLAVES_ESPERADAS) {
    if (!(clave in datos)) {
      throw new ErrorAnalisis(`La respuesta del modelo no incluyó "${clave}".`);
    }
  }

  const ideas = datos.ideasContenido;
  if (!Array.isArray(ideas) || ideas.length !== 3) {
    throw new ErrorAnalisis('"ideasContenido" no tiene exactamente 3 elementos.');
  }

  return datos as unknown as ResultadoAnalisis;
}

export async function analizarNegocio(negocio: NegocioInput): Promise<ResultadoAnalisis> {
  const clave = process.env.GROQ_API_KEY?.trim();

  if (!clave) {
    throw new ErrorAnalisis(
      "Falta configurar GROQ_API_KEY en el servidor. Sin esa variable, ZEK AI no puede generar análisis.",
    );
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
        temperature: 0.6,
        max_tokens: 2000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: INSTRUCCIONES },
          {
            role: "user",
            content: `Ficha del negocio a analizar:\n\n${fichaDelNegocio(negocio)}\n\nGenerá el análisis completo siguiendo el formato pedido.`,
          },
        ],
      }),
    });
  } catch (error) {
    const detalle = error instanceof Error ? error.message : "error desconocido";
    throw new ErrorAnalisis(`No se pudo contactar a Groq (${detalle}).`);
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401) {
      throw new ErrorAnalisis("Groq rechazó la API key. Revisá GROQ_API_KEY en .env.local.");
    }
    if (respuesta.status === 429) {
      throw new ErrorAnalisis("Se alcanzó el límite gratuito de Groq por ahora. Esperá un momento y reintentá.");
    }
    throw new ErrorAnalisis(`Groq respondió con error (HTTP ${respuesta.status}).`);
  }

  const datos = await respuesta.json();
  const contenido: string | undefined = datos?.choices?.[0]?.message?.content;

  if (!contenido) {
    throw new ErrorAnalisis("La respuesta del modelo no trajo texto.");
  }

  try {
    return validarResultado(extraerJson(contenido));
  } catch (error) {
    if (error instanceof ErrorAnalisis) throw error;
    throw new ErrorAnalisis("La respuesta del modelo no se pudo interpretar como el formato esperado.");
  }
}

export { ErrorAnalisis };
