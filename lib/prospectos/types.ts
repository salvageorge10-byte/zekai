/**
 * Modelo de datos de "Prospectar clientes".
 *
 * Namespace separado de lib/types.ts a propósito: "Nuevo análisis" y
 * "Prospectar" son flujos independientes y no comparten forma de datos.
 * Mezclarlos en un solo archivo de tipos los acopla sin necesidad.
 *
 * Misma regla que en el resto de ZEK: cualquier campo que no se pudo
 * conseguir de una fuente real es `null`, nunca un valor inventado.
 */

export type Rubro =
  | "restaurante"
  | "cafeteria"
  | "veterinaria"
  | "peluqueria"
  | "gimnasio"
  | "inmobiliaria"
  | "estetica"
  | "odontologia"
  | "hotel"
  | "taller"
  | "tienda"
  | "estudio"
  | "otro";

export type NivelPotencial = "alto" | "medio" | "bajo";

export type FuenteDatos = "google-places" | "openstreetmap";

/**
 * Pipeline de contacto. Cinco estados, sin "no interesado": ese descarte se
 * modela simplemente eliminando el prospecto guardado.
 */
export type EstadoProspecto =
  | "nuevo"
  | "para-contactar"
  | "contactado"
  | "respondio"
  | "cliente";

export interface AuditoriaSitio {
  responde: boolean;
  https: boolean;
  responsive: boolean;
  constructorGratuito: string | null;
  esRedSocial: string | null;
  ultimaModificacion: string | null;
  tieneTitulo: boolean;
  problemas: string[];
}

export interface NegocioProspecto {
  id: string;
  nombre: string;
  rubro: Rubro;
  rubroOriginal: string | null;
  zona: string | null;
  direccion: string | null;
  telefono: string | null;
  telefonoInternacional: string | null;
  sitioWeb: string | null;
  /** Solo se completa si el propio negocio lo publicó en su sitio web. */
  instagram: string | null;
  descripcion: string | null;
  mapsUrl: string | null;
  rating: number | null;
  cantidadResenas: number | null;
  /** Referencia opaca a una foto real de Google Places, o null si no hay. */
  fotoRef: string | null;
  /** Imagen og:image/twitter:image publicada por el propio sitio del negocio. */
  fotoUrl: string | null;
  /** Horario real (Google Places u OpenStreetMap), tal cual lo publicó el negocio. */
  horarios: string | null;
  fuente: FuenteDatos;
}

export interface FactorScore {
  etiqueta: string;
  puntos: number;
  detalle: string;
}

export interface Scoring {
  puntaje: number;
  nivel: NivelPotencial;
  factores: FactorScore[];
}

export interface Prospecto extends NegocioProspecto {
  auditoria: AuditoriaSitio | null;
  scoring: Scoring;
  buscadoEn: string;
}

export interface ParametrosBusquedaProspectos {
  rubro: string;
  ubicacion: string;
  cantidad: number;
}

export interface RespuestaBusquedaProspectos {
  prospectos: Prospecto[];
  fuente: FuenteDatos;
  advertencias: string[];
  totalEncontrado: number;
}

/**
 * Investigación generada por IA a partir de los datos reales del prospecto:
 * por qué contactarlo, cómo está su presencia web y qué le convendría. Nunca
 * decide el puntaje — eso lo calcula scoring.ts de forma determinista.
 */
export interface Investigacion {
  razones: string[];
  presenciaWeb: string;
  oportunidad: string;
}

/**
 * Modelo de la web generada para un prospecto. Es la única fuente de verdad:
 * el HTML final siempre se renderiza de acá de forma determinista
 * (lib/prospectos/sitio-render.ts), nunca lo escribe la IA directo.
 */
export interface SeccionSitio {
  id: string;
  tipo: string;
  titulo: string | null;
  contenidoHtml: string;
}

export interface PaletaSitio {
  fondo: string;
  superficie: string;
  texto: string;
  textoSuave: string;
  acento: string;
  acentoTexto: string;
}

export interface ModeloSitio {
  parPrimario: string;
  paleta: PaletaSitio;
  secciones: SeccionSitio[];
  generadoEn: string;
  actualizadoEn: string;
}

export interface MensajeChatSitio {
  id: string;
  rol: "usuario" | "ia";
  texto: string;
  fecha: string;
}

/** Un prospecto ya guardado en el historial, con su seguimiento. */
export interface ProspectoGuardado {
  id: string;
  prospecto: Prospecto;
  estado: EstadoProspecto;
  mensaje: string | null;
  notas: string | null;
  investigacion: Investigacion | null;
  sitio: ModeloSitio | null;
  chatSitio: MensajeChatSitio[];
  guardadoEn: string;
  actualizadoEn: string;
}
