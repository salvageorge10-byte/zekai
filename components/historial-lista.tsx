"use client";

import { History, Trash2 } from "lucide-react";
import type { AnalisisGuardado } from "@/lib/types";

interface Props {
  historial: AnalisisGuardado[];
  onAbrir: (analisis: AnalisisGuardado) => void;
  onEliminar: (id: string) => void;
}

export function HistorialLista({ historial, onAbrir, onEliminar }: Props) {
  if (historial.length === 0) {
    return (
      <div className="tarjeta vacio anim-surgir">
        <span className="vacio-glifo">
          <History size={20} />
        </span>
        <p className="vacio-titulo">Todavía no analizaste ningún negocio</p>
        <p className="vacio-texto">
          Los análisis que generes van a quedar guardados acá, en este navegador.
        </p>
      </div>
    );
  }

  return (
    <ul className="historial-lista anim-surgir">
      {historial.map((entrada) => {
        const fecha = new Date(entrada.fecha).toLocaleString("es-AR", {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        });

        return (
          <li key={entrada.id} className="tarjeta historial-item" onClick={() => onAbrir(entrada)}>
            <div className="historial-info">
              <span className="historial-nombre">{entrada.negocio.nombre}</span>
              <span className="historial-meta">
                {entrada.negocio.tipoNegocio} · {fecha}
              </span>
            </div>
            <button
              type="button"
              className="btn-icono"
              title="Eliminar del historial"
              onClick={(evento) => {
                evento.stopPropagation();
                onEliminar(entrada.id);
              }}
            >
              <Trash2 size={14} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
