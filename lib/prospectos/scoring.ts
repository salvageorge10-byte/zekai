import { definicionRubro } from "./rubros";
import { sitioEsDeficiente } from "./site-audit";
import type { AuditoriaSitio, FactorScore, NegocioProspecto, NivelPotencial, Scoring } from "./types";

/**
 * Scoring determinista de 0 a 100 — "Potencial ZEK".
 *
 * Deliberadamente NO lo calcula la IA. Un modelo puntuando el mismo negocio
 * dos veces devuelve números distintos, y una grilla que se ordena por
 * potencial deja de ser confiable. Acá las reglas son fijas, auditables y
 * reproducibles; la IA solo se usa para escribir el mensaje de contacto.
 *
 * El máximo alcanzable es 80 (nadie suma "sin web" y "web deficiente" a la
 * vez), así que se reescala a 0-100 al final.
 */

const PUNTOS_MAXIMOS = 80;

const PESOS = {
  sinWeb: 30,
  webDeficiente: 20,
  instagram: 15,
  interaccion: 10,
  contacto: 10,
  rubroMaximo: 15,
} as const;

function factorWeb(negocio: NegocioProspecto, auditoria: AuditoriaSitio | null): FactorScore {
  if (!negocio.sitioWeb) {
    return {
      etiqueta: "No tiene sitio web",
      puntos: PESOS.sinWeb,
      detalle: "Es la oportunidad más directa: hoy no aparece en Google fuera de Maps",
    };
  }

  if (auditoria && !auditoria.responde) {
    return {
      etiqueta: "El sitio está caído",
      puntos: PESOS.sinWeb,
      detalle: auditoria.problemas[0] ?? "El dominio figura cargado pero no responde",
    };
  }

  if (sitioEsDeficiente(auditoria)) {
    return {
      etiqueta: "Tiene sitio, pero deficiente",
      puntos: PESOS.webDeficiente,
      detalle: auditoria!.problemas.join(" · "),
    };
  }

  return {
    etiqueta: "Ya tiene un sitio en buen estado",
    puntos: 0,
    detalle: "Responde, es HTTPS y está adaptado a celulares",
  };
}

function factorInstagram(negocio: NegocioProspecto): FactorScore {
  if (!negocio.instagram) {
    return {
      etiqueta: "Sin Instagram detectado",
      puntos: 0,
      detalle: "No se encontró perfil público enlazado desde su sitio",
    };
  }

  return {
    etiqueta: "Instagram activo",
    puntos: PESOS.instagram,
    detalle: `Ya invierte en presencia digital (@${negocio.instagram})`,
  };
}

function factorInteraccion(negocio: NegocioProspecto): FactorScore {
  const resenas = negocio.cantidadResenas ?? 0;

  if (resenas >= 25) {
    return {
      etiqueta: "Buena tracción de clientes",
      puntos: PESOS.interaccion,
      detalle: `${resenas} reseñas en Google${negocio.rating ? ` · ${negocio.rating} estrellas` : ""}`,
    };
  }
  if (resenas >= 5) {
    return {
      etiqueta: "Algo de tracción",
      puntos: 5,
      detalle: `${resenas} reseñas en Google`,
    };
  }

  return {
    etiqueta: "Sin datos de interacción",
    puntos: 0,
    detalle: "No hay reseñas suficientes en Google para medirlo",
  };
}

function factorContacto(negocio: NegocioProspecto): FactorScore {
  if (negocio.telefono) {
    return {
      etiqueta: "Tiene contacto público",
      puntos: PESOS.contacto,
      detalle: `Teléfono disponible: ${negocio.telefono}`,
    };
  }

  if (negocio.instagram || negocio.sitioWeb) {
    return {
      etiqueta: "Contacto parcial",
      puntos: 4,
      detalle: "Sin teléfono público, pero hay un canal digital para escribirle",
    };
  }

  return {
    etiqueta: "Sin canal de contacto",
    puntos: 0,
    detalle: "Habría que averiguar cómo llegar al dueño",
  };
}

function factorRubro(negocio: NegocioProspecto): FactorScore {
  const definicion = definicionRubro(negocio.rubro);
  return {
    etiqueta: `Rubro con potencial: ${definicion.etiqueta}`,
    puntos: Math.min(definicion.valorWeb, PESOS.rubroMaximo),
    detalle: definicion.razonValorWeb,
  };
}

function nivelDesdePuntaje(puntaje: number): NivelPotencial {
  if (puntaje >= 65) return "alto";
  if (puntaje >= 40) return "medio";
  return "bajo";
}

/**
 * Un negocio cuya web ya funciona bien queda en potencial bajo, puntúe lo
 * que puntúe en todo lo demás: como mucho es una venta de rediseño, no de
 * sitio nuevo, y eso no se prioriza igual.
 */
function tieneWebSana(negocio: NegocioProspecto, auditoria: AuditoriaSitio | null): boolean {
  return Boolean(negocio.sitioWeb && auditoria?.responde && auditoria.problemas.length === 0);
}

export function calcularScore(
  negocio: NegocioProspecto,
  auditoria: AuditoriaSitio | null,
): Scoring {
  const factores: FactorScore[] = [
    factorWeb(negocio, auditoria),
    factorInstagram(negocio),
    factorInteraccion(negocio),
    factorContacto(negocio),
    factorRubro(negocio),
  ];

  const bruto = factores.reduce((total, f) => total + f.puntos, 0);
  const puntaje = Math.min(100, Math.round((bruto / PUNTOS_MAXIMOS) * 100));

  let nivel = nivelDesdePuntaje(puntaje);

  if (nivel !== "bajo" && tieneWebSana(negocio, auditoria)) {
    factores.push({
      etiqueta: "Techo por sitio en buen estado",
      puntos: 0,
      detalle: `Puntúa ${puntaje} por lo demás, pero su web ya funciona: como mucho es una venta de rediseño`,
    });
    nivel = "bajo";
  }

  return { puntaje, nivel, factores };
}

export const ETIQUETAS_NIVEL: Record<NivelPotencial, { emoji: string; texto: string }> = {
  alto: { emoji: "●", texto: "Potencial alto" },
  medio: { emoji: "●", texto: "Potencial medio" },
  bajo: { emoji: "●", texto: "Potencial bajo" },
};
