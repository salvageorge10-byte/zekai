"use client";

import { LayoutDashboard, Sparkles, Target } from "lucide-react";
import { COLOR_ESTADO_PROSPECTO } from "@/components/prospectar/insignias";
import { ETIQUETAS_ESTADO_PROSPECTO, ORDEN_ESTADOS_PROSPECTO } from "@/lib/prospectos/storage";
import type { ProspectoGuardado } from "@/lib/prospectos/types";
import type { AnalisisGuardado } from "@/lib/types";

interface Props {
  historial: AnalisisGuardado[];
  prospectos: ProspectoGuardado[];
  onIrANuevoAnalisis: () => void;
  onIrAProspectar: () => void;
  onAbrirHistorial: (tab: "analisis" | "prospectos") => void;
}

interface Movimiento {
  id: string;
  nombre: string;
  meta: string;
  fecha: string;
  tab: "analisis" | "prospectos";
}

export function InicioView({
  historial,
  prospectos,
  onIrANuevoAnalisis,
  onIrAProspectar,
  onAbrirHistorial,
}: Props) {
  const potencialAlto = prospectos.filter((p) => p.prospecto.scoring.nivel === "alto").length;
  const clientes = prospectos.filter((p) => p.estado === "cliente").length;

  const movimientos: Movimiento[] = [
    ...historial.map((a) => ({
      id: a.id,
      nombre: a.negocio.nombre,
      meta: "Análisis · " + a.negocio.tipoNegocio,
      fecha: a.fecha,
      tab: "analisis" as const,
    })),
    ...prospectos.map((p) => ({
      id: p.id,
      nombre: p.prospecto.nombre,
      meta: `Prospecto · ${ETIQUETAS_ESTADO_PROSPECTO[p.estado]}`,
      fecha: p.actualizadoEn,
      tab: "prospectos" as const,
    })),
  ]
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
    .slice(0, 6);

  const sinNada = historial.length === 0 && prospectos.length === 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button type="button" className="btn btn-primario" onClick={onIrANuevoAnalisis}>
          <Sparkles size={15} />
          Nuevo análisis
        </button>
        <button type="button" className="btn btn-secundario" onClick={onIrAProspectar}>
          <Target size={15} />
          Prospectar clientes
        </button>
      </div>

      {sinNada ? (
        <div className="tarjeta vacio anim-surgir">
          <span className="vacio-glifo">
            <LayoutDashboard size={20} />
          </span>
          <p className="vacio-titulo">Todavía no generaste nada</p>
          <p className="vacio-texto">
            Empezá por "Nuevo análisis" para un negocio puntual, o por "Prospectar clientes" para buscar
            varios a la vez. Acá vas a ver el resumen de todo.
          </p>
        </div>
      ) : (
        <>
          <section className="kpis anim-surgir">
            <div className="kpi">
              <p className="kpi-valor">{historial.length}</p>
              <p className="kpi-etiqueta">Análisis hechos</p>
            </div>
            <div className="kpi" style={{ ["--acento" as string]: "var(--cian)" }}>
              <p className="kpi-valor">{prospectos.length}</p>
              <p className="kpi-etiqueta">Prospectos guardados</p>
            </div>
            <div className="kpi" style={{ ["--acento" as string]: "var(--alto)" }}>
              <p className="kpi-valor">{potencialAlto}</p>
              <p className="kpi-etiqueta">Potencial alto</p>
            </div>
            <div className="kpi" style={{ ["--acento" as string]: "var(--lima)" }}>
              <p className="kpi-valor">{clientes}</p>
              <p className="kpi-etiqueta">Clientes cerrados</p>
            </div>
          </section>

          {prospectos.length > 0 && (
            <section className="tarjeta" style={{ padding: "1.25rem" }}>
              <p className="rotulo" style={{ marginBottom: "0.75rem" }}>
                Prospectos por estado
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {ORDEN_ESTADOS_PROSPECTO.map((estado) => {
                  const cantidad = prospectos.filter((p) => p.estado === estado).length;
                  return (
                    <button
                      key={estado}
                      type="button"
                      className="pastilla-estado"
                      style={{ cursor: "pointer" }}
                      onClick={() => onAbrirHistorial("prospectos")}
                    >
                      <span
                        className="punto-estado"
                        style={{ background: COLOR_ESTADO_PROSPECTO[estado] }}
                        aria-hidden="true"
                      />
                      {ETIQUETAS_ESTADO_PROSPECTO[estado]} · {cantidad}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {movimientos.length > 0 && (
            <section className="tarjeta" style={{ padding: "0.5rem" }}>
              <p className="rotulo" style={{ padding: "0.75rem 0.75rem 0" }}>
                Últimos movimientos
              </p>
              <ul className="historial-lista" style={{ padding: "0.5rem" }}>
                {movimientos.map((m) => (
                  <li
                    key={`${m.tab}-${m.id}`}
                    className="historial-item"
                    style={{ border: "none", background: "transparent" }}
                    onClick={() => onAbrirHistorial(m.tab)}
                  >
                    <div className="historial-info">
                      <span className="historial-nombre">{m.nombre}</span>
                      <span className="historial-meta">{m.meta}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
