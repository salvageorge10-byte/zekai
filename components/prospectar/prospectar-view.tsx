"use client";

import { Bookmark, Info, Radar, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { guardarProspectos, useProspectosGuardados } from "@/lib/prospectos/storage";
import type {
  FuenteDatos,
  ParametrosBusquedaProspectos,
  Prospecto,
} from "@/lib/prospectos/types";
import { mutarProspectoGuardado } from "@/lib/prospectos/storage";
import { BuscadorProspectos } from "./buscador-prospectos";
import { EditorSitio } from "./editor-sitio";
import { PanelProspecto } from "./panel-prospecto";
import { TarjetaProspecto } from "./tarjeta-prospecto";

type Filtro = "todos" | "alto" | "sin-web";

const FILTROS: Array<{ id: Filtro; etiqueta: string }> = [
  { id: "todos", etiqueta: "Todos" },
  { id: "alto", etiqueta: "Potencial alto" },
  { id: "sin-web", etiqueta: "Sin web" },
];

interface Props {
  iaDisponible: boolean;
}

export function ProspectarView({ iaDisponible }: Props) {
  const guardados = useProspectosGuardados();

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<{ mensaje: string; sugerencia?: string | null } | null>(null);
  const [advertencias, setAdvertencias] = useState<string[]>([]);
  const [prospectos, setProspectos] = useState<Prospecto[]>([]);
  const [fuente, setFuente] = useState<FuenteDatos | null>(null);
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [abierto, setAbierto] = useState<Prospecto | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busco, setBusco] = useState(false);
  const [editandoSitioId, setEditandoSitioId] = useState<string | null>(null);

  const guardadosPorId = useMemo(
    () => new Map(guardados.map((g) => [g.id, g])),
    [guardados],
  );

  const buscar = useCallback(async (parametros: ParametrosBusquedaProspectos) => {
    setCargando(true);
    setError(null);
    setAdvertencias([]);
    setSeleccionados(new Set());
    setFiltro("todos");
    setBusco(true);

    try {
      const respuesta = await fetch("/api/prospect/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parametros),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || "error" in datos) {
        setError({
          mensaje: "error" in datos ? datos.error : "La búsqueda falló sin detalle.",
          sugerencia: "sugerencia" in datos ? datos.sugerencia : null,
        });
        setProspectos([]);
        return;
      }

      setProspectos(datos.prospectos);
      setFuente(datos.fuente);
      setAdvertencias(datos.advertencias ?? []);
    } catch {
      setError({ mensaje: "No se pudo contactar al servidor." });
    } finally {
      setCargando(false);
    }
  }, []);

  function alternarSeleccion(id: string) {
    setSeleccionados((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  function guardarSeleccionados() {
    const elegidos = prospectos.filter((p) => seleccionados.has(p.id));
    if (elegidos.length === 0) return;
    guardarProspectos(elegidos);
    setSeleccionados(new Set());
  }

  const potencialAlto = prospectos.filter((p) => p.scoring.nivel === "alto").length;
  const sinWeb = prospectos.filter((p) => !p.sitioWeb).length;

  const conteos: Record<Filtro, number> = {
    todos: prospectos.length,
    alto: potencialAlto,
    "sin-web": sinWeb,
  };

  const prospectosVisibles = prospectos.filter((p) => {
    switch (filtro) {
      case "alto":
        return p.scoring.nivel === "alto";
      case "sin-web":
        return !p.sitioWeb;
      default:
        return true;
    }
  });

  const abiertoGuardado = abierto ? guardadosPorId.get(abierto.id) : undefined;
  const sitioGuardado = editandoSitioId ? guardadosPorId.get(editandoSitioId) : undefined;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
      <BuscadorProspectos cargando={cargando} iaDisponible={iaDisponible} onBuscar={buscar} />

      {error && (
        <div className="aviso error anim-surgir">
          <Info size={15} className="aviso-icono" />
          <span>
            <strong style={{ color: "var(--text-hi)" }}>{error.mensaje}</strong>
            {error.sugerencia && (
              <>
                <br />
                {error.sugerencia}
              </>
            )}
          </span>
        </div>
      )}

      {cargando && (
        <div className="tarjeta" style={{ padding: "1.25rem" }}>
          <p className="rotulo carga-titulo" style={{ marginBottom: "0.875rem" }}>
            Buscando negocios y auditando sus sitios
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="esqueleto" style={{ animationDelay: `${i * 0.09}s` }} />
            ))}
          </div>
        </div>
      )}

      {!cargando && !error && advertencias.length > 0 && (
        <div className="aviso anim-surgir">
          <Info size={15} className="aviso-icono" />
          <span>
            {advertencias.map((a, i) => (
              <span key={i} style={{ display: "block" }}>
                {a}
              </span>
            ))}
          </span>
        </div>
      )}

      {!cargando && prospectos.length > 0 && (
        <>
          <section className="kpis anim-surgir">
            <div className="kpi">
              <p className="kpi-valor">{prospectos.length}</p>
              <p className="kpi-etiqueta">Prospectos</p>
            </div>
            <div className="kpi" style={{ ["--acento" as string]: "var(--alto)" }}>
              <p className="kpi-valor">{potencialAlto}</p>
              <p className="kpi-etiqueta">Potencial alto</p>
            </div>
            <div className="kpi" style={{ ["--acento" as string]: "var(--cian)" }}>
              <p className="kpi-valor">{sinWeb}</p>
              <p className="kpi-etiqueta">Sin sitio web</p>
            </div>
            <div className="kpi" style={{ ["--acento" as string]: "var(--lima)" }}>
              <p className="kpi-valor">{seleccionados.size}</p>
              <p className="kpi-etiqueta">Seleccionados</p>
            </div>
          </section>

          <div className="sugerencias">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                className="chip-sugerencia"
                aria-pressed={filtro === f.id}
                onClick={() => setFiltro(f.id)}
              >
                {f.etiqueta} · {conteos[f.id]}
              </button>
            ))}
          </div>

          {prospectosVisibles.length > 0 ? (
            <div className="grid-prospectos">
              {prospectosVisibles.map((prospecto) => (
                <TarjetaProspecto
                  key={prospecto.id}
                  prospecto={prospecto}
                  seleccionado={seleccionados.has(prospecto.id)}
                  onAlternarSeleccion={() => alternarSeleccion(prospecto.id)}
                  onAbrir={() => setAbierto(prospecto)}
                />
              ))}
            </div>
          ) : (
            <div className="tarjeta vacio anim-surgir">
              <p className="vacio-texto">Ningún prospecto con ese filtro.</p>
            </div>
          )}

          <p className="campo-nota">
            Fuente: {fuente === "google-places" ? "Google Places" : "OpenStreetMap"}
          </p>
        </>
      )}

      {!cargando && prospectos.length === 0 && !error && !busco && (
        <div className="tarjeta vacio anim-surgir">
          <span className="vacio-glifo">
            <Radar size={20} />
          </span>
          <p className="vacio-titulo">Todavía no buscaste nada</p>
          <p className="vacio-texto">
            Elegí un rubro y una ciudad o zona arriba. Buscamos los negocios, auditamos su sitio y los
            ordenamos por Potencial ZEK.
          </p>
        </div>
      )}

      {!cargando && prospectos.length === 0 && !error && busco && (
        <div className="tarjeta vacio anim-surgir">
          <span className="vacio-glifo">
            <Radar size={20} />
          </span>
          <p className="vacio-titulo">Ninguno tenía Instagram ni teléfono</p>
          <p className="vacio-texto">
            Auditamos varios negocios de esa búsqueda, pero ninguno tenía Instagram publicado en su propio
            sitio (ni cargado en OpenStreetMap) ni un teléfono de contacto. Probá otro rubro o ampliá la zona.
          </p>
        </div>
      )}

      {seleccionados.size > 0 && (
        <div className="barra-seleccion anim-surgir">
          <span className="barra-seleccion-texto">
            <strong>{seleccionados.size}</strong> seleccionado{seleccionados.size === 1 ? "" : "s"}
          </span>
          <button type="button" className="btn btn-primario btn-chico" onClick={guardarSeleccionados}>
            <Bookmark size={13} />
            Guardar en historial
          </button>
          <button type="button" className="btn btn-fantasma btn-chico" onClick={() => setSeleccionados(new Set())}>
            <X size={13} />
            Cancelar
          </button>
        </div>
      )}

      {abierto && (
        <PanelProspecto
          key={abierto.id}
          prospecto={abierto}
          guardado={abiertoGuardado}
          onCerrar={() => setAbierto(null)}
          onGuardar={(borrador) => guardarProspectos([abierto], borrador)}
          onCambiarEstado={(estado) => mutarProspectoGuardado(abierto.id, { estado })}
          onGuardarMensaje={(mensaje) => mutarProspectoGuardado(abierto.id, { mensaje })}
          onGuardarInvestigacion={(investigacion) => mutarProspectoGuardado(abierto.id, { investigacion })}
          onGuardarNotas={(notas) => mutarProspectoGuardado(abierto.id, { notas })}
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
    </div>
  );
}
