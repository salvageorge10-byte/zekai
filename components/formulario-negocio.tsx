"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import type { NegocioInput } from "@/lib/types";

interface Props {
  cargando: boolean;
  deshabilitado: boolean;
  onAnalizar: (negocio: NegocioInput) => void;
}

export function FormularioNegocio({ cargando, deshabilitado, onAnalizar }: Props) {
  const [nombre, setNombre] = useState("");
  const [instagram, setInstagram] = useState("");
  const [tipoNegocio, setTipoNegocio] = useState("");
  const [infoAdicional, setInfoAdicional] = useState("");

  const listo = nombre.trim().length > 0 && tipoNegocio.trim().length > 0;

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!listo || cargando || deshabilitado) return;

    onAnalizar({
      nombre: nombre.trim(),
      instagram: instagram.trim().replace(/^@/, "") || null,
      tipoNegocio: tipoNegocio.trim(),
      infoAdicional: infoAdicional.trim() || null,
    });
  }

  return (
    <form className="tarjeta formulario anim-surgir" onSubmit={enviar}>
      <div className="formulario-encabezado">
        <h1 className="formulario-titulo">Analizar un negocio</h1>
        <p className="formulario-copete">
          Cargá los datos que tengas del negocio. Si no tenés acceso real a su
          Instagram, dejalo vacío o completá lo que sepas en información
          adicional — ZEK AI no inventa datos que no le des.
        </p>
      </div>

      <div className="formulario-grid">
        <div className="campo">
          <label className="rotulo" htmlFor="nombre">
            Nombre del negocio
          </label>
          <input
            id="nombre"
            className="entrada"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Pizzería Don Mario"
            required
          />
        </div>

        <div className="campo">
          <label className="rotulo" htmlFor="instagram">
            Instagram (opcional)
          </label>
          <input
            id="instagram"
            className="entrada"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="@usuario"
          />
        </div>

        <div className="campo campo-ancho">
          <label className="rotulo" htmlFor="tipoNegocio">
            Tipo de negocio
          </label>
          <input
            id="tipoNegocio"
            className="entrada"
            value={tipoNegocio}
            onChange={(e) => setTipoNegocio(e.target.value)}
            placeholder="Ej: restaurante, peluquería, estudio jurídico…"
            required
          />
        </div>

        <div className="campo campo-ancho">
          <label className="rotulo" htmlFor="infoAdicional">
            Información adicional (opcional)
          </label>
          <textarea
            id="infoAdicional"
            className="textarea"
            value={infoAdicional}
            onChange={(e) => setInfoAdicional(e.target.value)}
            placeholder="Zona, si tiene web o no, cantidad de sucursales, algo que hayas visto en su perfil, lo que tengas a mano…"
          />
          <p className="campo-nota">
            Cuanto más contexto real cargues acá, mejor sale el análisis.
          </p>
        </div>
      </div>

      <div className="formulario-acciones">
        <button
          type="submit"
          className="btn btn-primario"
          disabled={!listo || cargando || deshabilitado}
        >
          {cargando ? (
            <Loader2 size={16} className="girando" />
          ) : (
            <Sparkles size={16} />
          )}
          {cargando ? "Analizando…" : "Analizar"}
        </button>
      </div>

      {deshabilitado && (
        <p className="campo-nota" style={{ marginTop: "0.75rem" }}>
          Falta configurar GROQ_API_KEY en el servidor para poder analizar.
        </p>
      )}
    </form>
  );
}
