/**
 * Modelo de datos de ZEK AI.
 *
 * `NegocioInput` es siempre lo que el usuario tipeó a mano: nunca se
 * completa ni se corrige con datos de Instagram u otra fuente que no
 * tengamos acceso real a verificar.
 */

export interface NegocioInput {
  nombre: string;
  instagram: string | null;
  tipoNegocio: string;
  infoAdicional: string | null;
}

/** Las 7 salidas que pide el flujo de análisis, en el orden en que se muestran. */
export interface ResultadoAnalisis {
  analisis: string;
  problemas: string[];
  tipoWebRecomendada: string;
  servicios: string[];
  propuesta: string;
  mensajeInstagram: string;
  ideasContenido: string[];
}

export interface RespuestaAnalisis {
  resultado: ResultadoAnalisis;
}

export interface RespuestaError {
  error: string;
}

/** Un análisis ya generado, tal como vive en el historial local. */
export interface AnalisisGuardado {
  id: string;
  negocio: NegocioInput;
  resultado: ResultadoAnalisis;
  fecha: string;
}
