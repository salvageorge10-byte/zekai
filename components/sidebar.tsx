"use client";

import { History, LayoutDashboard, Sparkles, Target } from "lucide-react";

export type Vista = "inicio" | "nuevo" | "prospectar" | "historial";

interface Props {
  vista: Vista;
  onCambiarVista: (vista: Vista) => void;
  totalHistorial: number;
  iaDisponible: boolean | null;
}

export function Sidebar({
  vista,
  onCambiarVista,
  totalHistorial,
  iaDisponible,
}: Props) {
  const items = [
    { id: "inicio" as const, etiqueta: "Inicio", icono: LayoutDashboard, conteo: null },
    { id: "nuevo" as const, etiqueta: "Nuevo análisis", icono: Sparkles, conteo: null },
    { id: "prospectar" as const, etiqueta: "Prospectar clientes", icono: Target, conteo: null },
    {
      id: "historial" as const,
      etiqueta: "Historial",
      icono: History,
      conteo: totalHistorial,
    },
  ];

  return (
    <aside className="sidebar">
      <div className="marca">
        <span className="marca-glifo" aria-hidden="true">
          ZK
        </span>
        <span className="marca-texto">
          <span className="marca-nombre">ZEK AI</span>
          <span className="marca-sub">Propuestas</span>
        </span>
      </div>

      <nav className="nav" aria-label="Secciones">
        {items.map(({ id, etiqueta, icono: Icono, conteo }) => (
          <button
            key={id}
            type="button"
            className="nav-item"
            aria-current={vista === id ? "page" : undefined}
            onClick={() => onCambiarVista(id)}
          >
            <Icono size={15} />
            {etiqueta}
            {conteo !== null && conteo > 0 && (
              <span className="conteo">{conteo}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-pie">
        <span className="estado-servicio">
          <span
            className={`punto ${iaDisponible ? "on" : "off"}`}
            aria-hidden="true"
          />
          IA
          <span style={{ marginLeft: "auto", opacity: 0.7 }}>
            {iaDisponible === null
              ? "…"
              : iaDisponible
                ? "activa"
                : "sin configurar"}
          </span>
        </span>
      </div>
    </aside>
  );
}
