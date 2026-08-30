"use client";

import { Download, Target, Trash2 } from "lucide-react";
import { useState } from "react";
import { descargarCsv, generarCsvProspectos, nombreArchivoCsvProspectos } from "@/lib/prospectos/csv";
import { etiquetaRubro } from "@/lib/prospectos/rubros";
import {
  eliminarProspectoGuardado,
  mutarProspectoGuardado,
  useProspectosGuardados,
} from "@/lib/prospectos/storage";
import type { ProspectoGuardado } from "@/lib/prospectos/types";
import { EditorSitio } from "./editor-sitio";
import { InsigniaScore, SelectorEstadoProspecto } from "./insignias";
import { PanelProspecto } from "./panel-prospecto";

export function HistorialProspectosLista() {
  const guardados = useProspectosGuardados();
  const [abierto, setAbierto] = useState<ProspectoGuardado | null>(null);
  const [editandoSitioId, setEditandoSitioId] = useState<string | null>(null);

  if (guardados.length === 0) {
    return (
      <div className="tarjeta vacio anim-surgir">
        <span className="vacio-glifo">
          <Target size={20} />
        </span>
        <p className="vacio-titulo">Todavía no guardaste ningún prospecto</p>
        <p className="vacio-texto">
          Buscalos en "Prospectar clientes", seleccionalos y guardalos acá para armarles el mensaje y
          seguirles el estado.
        </p>
      </div>
    );
  }

  const abiertoActualizado = abierto ? guardados.find((g) => g.id === abierto.id) ?? null : null;
  const sitioGuardado = editandoSitioId ? guardados.find((g) => g.id === editandoSitioId) ?? null : null;

  function exportar() {
    descargarCsv(generarCsvProspectos(guardados), nombreArchivoCsvProspectos());
  }

  return (
    <>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button type="button" className="btn btn-secundario btn-chico" onClick={exportar}>
          <Download size={13} />
          Exportar CSV ({guardados.length})
        </button>
      </div>

      <ul className="grid-prospectos anim-surgir" style={{ listStyle: "none" }}>
        {guardados.map((g) => (
          <li key={g.id} className="tarjeta tarjeta-prospecto" onClick={() => setAbierto(g)}>
            <div className="tarjeta-prospecto-cuerpo">
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem" }}>
                <span className="tarjeta-prospecto-nombre">{g.prospecto.nombre}</span>
                <InsigniaScore puntaje={g.prospecto.scoring.puntaje} nivel={g.prospecto.scoring.nivel} />
              </div>
              <div className="tarjeta-prospecto-meta">
                <span>
                  {etiquetaRubro(g.prospecto.rubro)}
                  {g.prospecto.zona ? ` · ${g.prospecto.zona}` : ""}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginTop: "0.25rem" }}>
                <SelectorEstadoProspecto
                  valor={g.estado}
                  onCambiar={(estado) => mutarProspectoGuardado(g.id, { estado })}
                />
                <button
                  type="button"
                  className="btn-icono"
                  title="Quitar del historial"
                  onClick={(e) => {
                    e.stopPropagation();
                    eliminarProspectoGuardado(g.id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {abiertoActualizado && (
        <PanelProspecto
          key={abiertoActualizado.id}
          prospecto={abiertoActualizado.prospecto}
          guardado={abiertoActualizado}
          onCerrar={() => setAbierto(null)}
          onGuardar={() => {}}
          onCambiarEstado={(estado) => mutarProspectoGuardado(abiertoActualizado.id, { estado })}
          onGuardarMensaje={(mensaje) => mutarProspectoGuardado(abiertoActualizado.id, { mensaje })}
          onGuardarInvestigacion={(investigacion) => mutarProspectoGuardado(abiertoActualizado.id, { investigacion })}
          onGuardarNotas={(notas) => mutarProspectoGuardado(abiertoActualizado.id, { notas })}
          onCrearWeb={(id) => setEditandoSitioId(id)}
        />
      )}

      {sitioGuardado && (
        <EditorSitio
          key={sitioGuardado.id}
          prospecto={sitioGuardado.prospecto}
          guardado={sitioGuardado}
          onCerrar={() => setEditandoSitioId(null)}
        />
      )}
    </>
  );
}
