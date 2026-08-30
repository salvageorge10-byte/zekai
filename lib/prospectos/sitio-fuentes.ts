/**
 * Pares tipográficos curados para las webs generadas.
 *
 * La IA elige un `id` de esta lista en vez de inventar nombres de fuente:
 * así garantizamos que la URL de Google Fonts siempre carga algo real, y que
 * ninguna web generada usa Arial/Roboto/Inter por default. A propósito no
 * repiten las tipografías del shell de ZEK AI (Familjen/Hanken/IBM Plex
 * Mono) — cada web generada tiene que sentirse suya, no una reskin de la
 * herramienta.
 */

export interface ParTipografico {
  id: string;
  display: string;
  cuerpo: string;
  personalidad: string;
}

export const PARES_TIPOGRAFICOS: ParTipografico[] = [
  {
    id: "editorial",
    display: "Fraunces",
    cuerpo: "Work Sans",
    personalidad: "Elegante y editorial: estética, hotelería boutique, estudios profesionales, gastronomía de autor",
  },
  {
    id: "brutalista-tech",
    display: "Archivo Black",
    cuerpo: "Archivo",
    personalidad: "Fuerte y directo: talleres, gimnasios, comercios urbanos",
  },
  {
    id: "organico-calido",
    display: "Young Serif",
    cuerpo: "Nunito Sans",
    personalidad: "Cálido y cercano: veterinarias, cafeterías, peluquerías de barrio",
  },
  {
    id: "premium-lujo",
    display: "Cormorant",
    cuerpo: "Karla",
    personalidad: "Lujo discreto: inmobiliarias premium, spas, joyerías",
  },
  {
    id: "vibrante-moderno",
    display: "Unbounded",
    cuerpo: "Manrope",
    personalidad: "Vibrante y contemporáneo: gimnasios boutique, estudios de diseño, marcas jóvenes",
  },
  {
    id: "clasico-confiable",
    display: "Libre Baskerville",
    cuerpo: "Source Sans 3",
    personalidad: "Serio y confiable: odontología, estudios jurídicos o contables, inmobiliarias tradicionales",
  },
  {
    id: "minimal-editorial",
    display: "Instrument Serif",
    cuerpo: "Instrument Sans",
    personalidad: "Minimalista editorial: arquitectura, fotografía, estudios creativos",
  },
  {
    id: "urbano-audaz",
    display: "Bebas Neue",
    cuerpo: "Barlow",
    personalidad: "Audaz y urbano: gastronomía casual, delivery, moda urbana",
  },
  {
    id: "acogedor-artesanal",
    display: "DM Serif Display",
    cuerpo: "DM Sans",
    personalidad: "Acogedor y artesanal: panaderías, cafeterías, productos artesanales",
  },
  {
    id: "tecnico-ordenado",
    display: "Sora",
    cuerpo: "Sora",
    personalidad: "Técnico y ordenado: talleres mecánicos, servicios técnicos, comercios generales",
  },
];

const POR_ID = new Map(PARES_TIPOGRAFICOS.map((p) => [p.id, p]));

export function parTipografico(id: string): ParTipografico {
  return POR_ID.get(id) ?? PARES_TIPOGRAFICOS[0];
}

function familiaUrl(nombre: string, pesos: string): string {
  return `family=${nombre.replace(/ /g, "+")}:wght@${pesos}`;
}

/** URL de Google Fonts para cargar ambas tipografías del par en un solo <link>. */
export function urlGoogleFonts(par: ParTipografico): string {
  const partes = [familiaUrl(par.display, "400;500;600;700"), familiaUrl(par.cuerpo, "400;500;600")];
  return `https://fonts.googleapis.com/css2?${partes.join("&")}&display=swap`;
}
