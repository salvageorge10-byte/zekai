"use client";

import { useSyncExternalStore } from "react";
import type { AnalisisGuardado } from "./types";

/**
 * Historial de análisis, persistido en localStorage.
 *
 * Mismo patrón de external store que el resto de las herramientas de ZEK:
 * sin desajuste de hidratación y sincronizado entre pestañas gratis vía el
 * evento `storage`.
 */

const CLAVE_HISTORIAL = "zek.ai.historial.v1";
const MAX_HISTORIAL = 100;

const VACIO: AnalisisGuardado[] = [];

let cache: AnalisisGuardado[] | null = null;
const escuchas = new Set<() => void>();

function hayLocalStorage(): boolean {
  try {
    return typeof window !== "undefined" && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

function leerDelDisco(): AnalisisGuardado[] {
  if (!hayLocalStorage()) return VACIO;
  try {
    const crudo = window.localStorage.getItem(CLAVE_HISTORIAL);
    if (!crudo) return VACIO;
    return JSON.parse(crudo) as AnalisisGuardado[];
  } catch {
    return VACIO;
  }
}

function escribirEnDisco(historial: AnalisisGuardado[]): void {
  if (!hayLocalStorage()) return;
  try {
    window.localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(historial));
  } catch {
    // Cuota llena o modo privado: seguimos en memoria, no rompemos la app.
  }
}

function snapshot(): AnalisisGuardado[] {
  if (!hayLocalStorage()) return VACIO;
  if (cache === null) cache = leerDelDisco();
  return cache;
}

function snapshotServidor(): AnalisisGuardado[] {
  return VACIO;
}

function notificar(): void {
  for (const escucha of escuchas) escucha();
}

function suscribir(alCambiar: () => void): () => void {
  escuchas.add(alCambiar);

  function alStorage(evento: StorageEvent) {
    if (evento.key === CLAVE_HISTORIAL) {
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

export function useHistorial(): AnalisisGuardado[] {
  return useSyncExternalStore(suscribir, snapshot, snapshotServidor);
}

export function guardarAnalisis(entrada: AnalisisGuardado): void {
  const historial = [entrada, ...snapshot()].slice(0, MAX_HISTORIAL);
  cache = historial;
  escribirEnDisco(historial);
  notificar();
}

export function eliminarAnalisis(id: string): void {
  const historial = snapshot().filter((a) => a.id !== id);
  cache = historial;
  escribirEnDisco(historial);
  notificar();
}

export function limpiarHistorial(): void {
  cache = [];
  if (hayLocalStorage()) {
    try {
      window.localStorage.removeItem(CLAVE_HISTORIAL);
    } catch {
      // Sin acceso al almacenamiento: al menos limpiamos la memoria.
    }
  }
  notificar();
}
