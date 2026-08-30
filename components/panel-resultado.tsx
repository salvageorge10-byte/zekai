"use client";

import {
  AlertTriangle,
  AtSign,
  Check,
  Copy,
  LayoutTemplate,
  Layers,
  Lightbulb,
  Plus,
  ScanSearch,
  FileText,
} from "lucide-react";
import { useState } from "react";
import type { NegocioInput, ResultadoAnalisis } from "@/lib/types";

interface Props {
  negocio: NegocioInput;
  resultado: ResultadoAnalisis;
  fecha: string;
  onNuevoAnalisis: () => void;
}

function BotonCopiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // Sin acceso al portapapeles: no rompemos la UI por esto.
    }
  }

  return (
    <button type="button" className="btn btn-secundario btn-chico" onClick={copiar}>
      {copiado ? <Check size={13} /> : <Copy size={13} />}
      {copiado ? "Copiado" : "Copiar"}
    </button>
  );
}

export function PanelResultado({ negocio, resultado, fecha, onNuevoAnalisis }: Props) {
  const fechaFormateada = new Date(fecha).toLocaleString("es-AR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="resultado anim-surgir">
      <div className="resultado-cabecera">
        <div style={{ flex: 1, minWidth: 0 }}>
          <p className="resultado-negocio">{negocio.nombre}</p>
          <p className="resultado-meta">
            {negocio.tipoNegocio}
            {negocio.instagram ? ` · @${negocio.instagram}` : ""} · {fechaFormateada}
          </p>
        </div>
        <button type="button" className="btn btn-secundario btn-chico" onClick={onNuevoAnalisis}>
          <Plus size={14} />
          Nuevo análisis
        </button>
      </div>

      <section className="tarjeta resultado-bloque">
        <h2 className="bloque-titulo">
          <ScanSearch size={14} />
          Análisis del negocio
        </h2>
        <p className="bloque-texto">{resultado.analisis}</p>
      </section>

      <section className="tarjeta resultado-bloque">
        <h2 className="bloque-titulo">
          <AlertTriangle size={14} />
          Problemas y mejoras en su presencia online
        </h2>
        <ul className="lista-vinetas">
          {resultado.problemas.map((item, i) => (
            <li key={i} className="item-vineta">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="tarjeta resultado-bloque">
        <h2 className="bloque-titulo">
          <LayoutTemplate size={14} />
          Tipo de web recomendada
        </h2>
        <p className="bloque-texto">{resultado.tipoWebRecomendada}</p>
      </section>

      <section className="tarjeta resultado-bloque">
        <h2 className="bloque-titulo">
          <Layers size={14} />
          Servicios de ZEK para ofrecer
        </h2>
        <ul className="lista-vinetas">
          {resultado.servicios.map((item, i) => (
            <li key={i} className="item-vineta">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="tarjeta resultado-bloque">
        <h2 className="bloque-titulo">
          <FileText size={14} />
          Propuesta comercial
        </h2>
        <div className="caja-copiable">{resultado.propuesta}</div>
        <div className="bloque-acciones">
          <BotonCopiar texto={resultado.propuesta} />
        </div>
      </section>

      <section className="tarjeta resultado-bloque">
        <h2 className="bloque-titulo">
          <AtSign size={14} />
          Mensaje para Instagram
        </h2>
        <div className="caja-copiable">{resultado.mensajeInstagram}</div>
        <div className="bloque-acciones">
          <BotonCopiar texto={resultado.mensajeInstagram} />
        </div>
      </section>

      <section className="tarjeta resultado-bloque">
        <h2 className="bloque-titulo">
          <Lightbulb size={14} />
          Ideas de contenido
        </h2>
        <ul className="lista-vinetas">
          {resultado.ideasContenido.map((item, i) => (
            <li key={i} className="item-vineta">
              {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
