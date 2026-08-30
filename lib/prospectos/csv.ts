import { etiquetaRubro } from "./rubros";
import { urlInstagram } from "./social";
import { ETIQUETAS_ESTADO_PROSPECTO } from "./storage";
import type { ProspectoGuardado } from "./types";

/**
 * Exportación de prospectos guardados a CSV.
 *
 * BOM UTF-8 para que Excel no rompa las tildes, y escapado de comillas para
 * que un campo con comas o comillas no desalinee las columnas.
 */

const COLUMNAS = [
  "Nombre",
  "Rubro",
  "Zona",
  "Instagram",
  "Web",
  "Teléfono",
  "Potencial ZEK",
  "Estado",
  "Notas",
] as const;

function escapar(valor: string | null | undefined): string {
  if (valor == null || valor === "") return "";

  const texto = String(valor).replace(/\r?\n/g, " ").trim();
  if (/[",;]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

export function generarCsvProspectos(guardados: ProspectoGuardado[]): string {
  const filas: string[] = [COLUMNAS.join(",")];

  for (const g of guardados) {
    const p = g.prospecto;
    filas.push(
      [
        escapar(p.nombre),
        escapar(etiquetaRubro(p.rubro)),
        escapar(p.zona ?? "No encontrado"),
        escapar(p.instagram ? urlInstagram(p.instagram) : "No encontrado"),
        escapar(p.sitioWeb ?? "No tiene"),
        escapar(p.telefono ?? "No encontrado"),
        String(p.scoring.puntaje),
        escapar(ETIQUETAS_ESTADO_PROSPECTO[g.estado]),
        escapar(g.notas ?? ""),
      ].join(","),
    );
  }

  return filas.join("\r\n");
}

export function descargarCsv(contenido: string, nombreArchivo: string): void {
  const BOM = String.fromCharCode(0xfeff);
  const blob = new Blob([BOM + contenido], { type: "text/csv;charset=utf-8;" });

  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}

export function nombreArchivoCsvProspectos(): string {
  const fecha = new Date().toISOString().slice(0, 10);
  return `zek-ai-prospectos-${fecha}.csv`;
}
