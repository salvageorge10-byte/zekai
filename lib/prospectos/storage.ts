"use client";

import { useSyncExternalStore } from "react";
import type { EstadoProspecto, MensajeChatSitio, ModeloSitio, Prospecto, ProspectoGuardado } from "./types";

/**
 * Prospectos guardados desde "Prospectar clientes", persistidos en
 * localStorage. Store separado del historial de análisis (lib/storage.ts):
 * son dos flujos distintos y no hay motivo para acoplarlos.
 */

const CLAVE = "zek.ai.prospectos.v1";

const VACIO: ProspectoGuardado[] = [];

let cache: ProspectoGuardado[] | null = null;
const escuchas = new Set<() => void>();

function hayLocalStorage(): boolean {
  try {
    return typeof window !== "undefined" && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

function leerDelDisco(): ProspectoGuardado[] {
  if (!hayLocalStorage()) return VACIO;
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (!crudo) return VACIO;
    return JSON.parse(crudo) as ProspectoGuardado[];
  } catch {
    return VACIO;
  }
}

function escribirEnDisco(lista: ProspectoGuardado[]): void {
  if (!hayLocalStorage()) return;
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    // Cuota llena o modo privado: seguimos en memoria, no rompemos la app.
  }
}

function snapshot(): ProspectoGuardado[] {
  if (!hayLocalStorage()) return VACIO;
  if (cache === null) cache = leerDelDisco();
  return cache;
}

function snapshotServidor(): ProspectoGuardado[] {
  return VACIO;
}

function notificar(): void {
  for (const escucha of escuchas) escucha();
}

function suscribir(alCambiar: () => void): () => void {
  escuchas.add(alCambiar);

  function alStorage(evento: StorageEvent) {
    if (evento.key === CLAVE) {
      cache = null;
      notificar();
    }
  }

  window.addEventListener("storage", alStorage);

  return () => {
    escuchas.delete(alCambiar);
    window.removeEventListener("storage", alStorage);
  };
}

export function useProspectosGuardados(): ProspectoGuardado[] {
  return useSyncExternalStore(suscribir, snapshot, snapshotServidor);
}

/**
 * Guarda varios prospectos de una: los que ya estaban guardados no se
 * duplican. `borrador` traslada lo que ya se generó en el panel (mensaje,
 * notas, investigación) antes de guardar — si no, guardar tira ese trabajo.
 */
export function guardarProspectos(
  prospectos: Prospecto[],
  borrador?: Partial<Pick<ProspectoGuardado, "mensaje" | "notas" | "investigacion">>,
): void {
  const actuales = snapshot();
  const idsExistentes = new Set(actuales.map((p) => p.prospecto.id));
  const ahora = new Date().toISOString();

  const nuevos: ProspectoGuardado[] = prospectos
    .filter((p) => !idsExistentes.has(p.id))
    .map((prospecto) => ({
      id: prospecto.id,
      prospecto,
      estado: "nuevo",
      mensaje: borrador?.mensaje ?? null,
      notas: borrador?.notas ?? null,
      investigacion: borrador?.investigacion ?? null,
      sitio: null,
      chatSitio: [],
      guardadoEn: ahora,
      actualizadoEn: ahora,
    }));

  if (nuevos.length === 0) return;

  const lista = [...nuevos, ...actuales];
  cache = lista;
  escribirEnDisco(lista);
  notificar();
}

export function mutarProspectoGuardado(
  id: string,
  cambios: Partial<Pick<ProspectoGuardado, "estado" | "mensaje" | "notas" | "investigacion" | "sitio">>,
): void {
  const actuales = snapshot();
  const lista = actuales.map((p) =>
    p.id === id
      ? { ...p, ...cambios, actualizadoEn: new Date().toISOString() }
      : p,
  );
  cache = lista;
  escribirEnDisco(lista);
  notificar();
}

/** Actualiza el sitio y agrega los mensajes de chat de ese intercambio en un solo paso. */
export function aplicarEdicionSitio(
  id: string,
  sitio: ModeloSitio,
  mensajesNuevos: MensajeChatSitio[],
): void {
  const actuales = snapshot();
  const lista = actuales.map((p) =>
    p.id === id
      ? {
          ...p,
          sitio,
          chatSitio: [...p.chatSitio, ...mensajesNuevos],
          actualizadoEn: new Date().toISOString(),
        }
      : p,
  );
  cache = lista;
  escribirEnDisco(lista);
  notificar();
}

export function eliminarProspectoGuardado(id: string): void {
  const lista = snapshot().filter((p) => p.id !== id);
  cache = lista;
  escribirEnDisco(lista);
  notificar();
}

export const ETIQUETAS_ESTADO_PROSPECTO: Record<EstadoProspecto, string> = {
  nuevo: "Nuevo",
  "para-contactar": "Para contactar",
  contactado: "Contactado",
  respondio: "Respondió",
  cliente: "Cliente",
};

export const ORDEN_ESTADOS_PROSPECTO: EstadoProspecto[] = [
  "nuevo",
  "para-contactar",
  "contactado",
  "respondio",
  "cliente",
];
