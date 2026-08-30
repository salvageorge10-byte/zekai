"use client";

import { Loader2, Search } from "lucide-react";
import { useState } from "react";
import { RUBROS } from "@/lib/prospectos/rubros";
import type { ParametrosBusquedaProspectos } from "@/lib/prospectos/types";

const SUGERENCIAS: Array<{ rubro: string; ubicacion: string }> = [
  { rubro: "Restaurante", ubicacion: "Palermo, Buenos Aires" },
  { rubro: "Peluquería", ubicacion: "Córdoba Capital" },
  { rubro: "Gimnasio", ubicacion: "Rosario, Santa Fe" },
  { rubro: "Veterinaria", ubicacion: "La Plata, Buenos Aires" },
];

interface Props {
  cargando: boolean;
  iaDisponible: boolean;
  onBuscar: (parametros: ParametrosBusquedaProspectos) => void;
}

export function BuscadorProspectos({ cargando, iaDisponible, onBuscar }: Props) {
  const [rubro, setRubro] = useState("Restaurante");
  const [ubicacion, setUbicacion] = useState("");
  const [cantidad, setCantidad] = useState(20);

  const puedeBuscar = rubro.trim().length > 1 && ubicacion.trim().length > 1;

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!puedeBuscar || cargando) return;
    onBuscar({ rubro: rubro.trim(), ubicacion: ubicacion.trim(), cantidad });
  }

  return (
    <section className="tarjeta buscador anim-surgir">
      <form onSubmit={enviar}>
        <div className="buscador-grid">
          <div className="campo">
            <label className="rotulo" htmlFor="campo-rubro">
              Rubro
            </label>
            <input
              id="campo-rubro"
              className="entrada"
              list="lista-rubros"
              value={rubro}
              onChange={(e) => setRubro(e.target.value)}
              placeholder="Restaurante, gimnasio…"
              autoComplete="off"
            />
            <datalist id="lista-rubros">
              {RUBROS.filter((r) => r.id !== "otro").map((r) => (
                <option key={r.id} value={r.etiqueta} />
              ))}
            </datalist>
          </div>

          <div className="campo">
            <label className="rotulo" htmlFor="campo-ubicacion">
              Ciudad / zona
            </label>
            <input
              id="campo-ubicacion"
              className="entrada"
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
              placeholder="Barrio, ciudad o zona"
              autoComplete="off"
            />
          </div>

          <div className="campo">
            <label className="rotulo" htmlFor="campo-cantidad">
              Cantidad
            </label>
            <select
              id="campo-cantidad"
              className="selector"
              value={cantidad}
              onChange={(e) => setCantidad(Number(e.target.value))}
            >
              {[10, 20, 30, 40, 60].map((n) => (
                <option key={n} value={n}>
                  {n} resultados
                </option>
              ))}
            </select>
          </div>

          <div className="campo campo-accion">
            <button type="submit" className="btn btn-primario" disabled={!puedeBuscar || cargando}>
              {cargando ? <Loader2 size={15} className="girando" /> : <Search size={15} />}
              {cargando ? "Buscando…" : "Buscar"}
            </button>
          </div>
        </div>
      </form>

      <div className="sugerencias">
        <span className="rotulo" style={{ margin: 0, marginRight: "0.25rem" }}>
          Probá con
        </span>
        {SUGERENCIAS.map((s) => (
          <button
            key={`${s.rubro}-${s.ubicacion}`}
            type="button"
            className="chip-sugerencia"
            disabled={cargando}
            onClick={() => {
              setRubro(s.rubro);
              setUbicacion(s.ubicacion);
            }}
          >
            {s.rubro} · {s.ubicacion}
          </button>
        ))}
      </div>

      {!iaDisponible && (
        <p className="campo-nota" style={{ marginTop: "0.75rem" }}>
          Falta configurar GROQ_API_KEY para poder generar mensajes de contacto. La búsqueda y el puntaje funcionan igual.
        </p>
      )}
    </section>
  );
}
