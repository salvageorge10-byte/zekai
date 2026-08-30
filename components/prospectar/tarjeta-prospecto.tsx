"use client";

import { AtSign, Globe, MapPin, Phone } from "lucide-react";
import { etiquetaRubro } from "@/lib/prospectos/rubros";
import { urlInstagram } from "@/lib/prospectos/social";
import type { Prospecto } from "@/lib/prospectos/types";
import { AvatarNegocio, InsigniaScore } from "./insignias";

interface Props {
  prospecto: Prospecto;
  seleccionado: boolean;
  onAlternarSeleccion: () => void;
  onAbrir: () => void;
}

export function TarjetaProspecto({ prospecto, seleccionado, onAlternarSeleccion, onAbrir }: Props) {
  const factoresTop = prospecto.scoring.factores.filter((f) => f.puntos > 0).slice(0, 2);

  return (
    <article
      className={`tarjeta tarjeta-prospecto anim-surgir${seleccionado ? " seleccionada" : ""}`}
      onClick={onAbrir}
    >
      <input
        type="checkbox"
        className="tarjeta-prospecto-check"
        checked={seleccionado}
        onChange={onAlternarSeleccion}
        onClick={(e) => e.stopPropagation()}
        aria-label={`Seleccionar ${prospecto.nombre}`}
      />

      <AvatarNegocio prospecto={prospecto} variante="tarjeta" />

      <div className="tarjeta-prospecto-cuerpo">
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem" }}>
          <span className="tarjeta-prospecto-nombre">{prospecto.nombre}</span>
          <InsigniaScore puntaje={prospecto.scoring.puntaje} nivel={prospecto.scoring.nivel} />
        </div>

        <div className="tarjeta-prospecto-meta">
          <span className="meta-fila">
            <MapPin size={12} />
            {etiquetaRubro(prospecto.rubro)}
            {prospecto.zona ? ` · ${prospecto.zona}` : ""}
          </span>
          {prospecto.instagram ? (
            <span className="meta-fila">
              <AtSign size={12} />
              @{prospecto.instagram}
            </span>
          ) : (
            prospecto.telefono && (
              <span className="meta-fila">
                <Phone size={12} />
                {prospecto.telefono}
              </span>
            )
          )}
          {prospecto.sitioWeb ? (
            <a
              className="meta-fila meta-enlace"
              href={prospecto.sitioWeb}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
            >
              <Globe size={12} />
              {prospecto.sitioWeb.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </a>
          ) : (
            <span className="chip-sin-web">
              <Globe size={11} />
              Sin sitio web
            </span>
          )}
        </div>

        {factoresTop.length > 0 && (
          <div className="tarjeta-prospecto-factores">
            {factoresTop.map((f) => (
              <span key={f.etiqueta} className="factor-mini">
                {f.etiqueta}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
