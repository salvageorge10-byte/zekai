"use client";

import { AlertTriangle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useProspectosGuardados } from "@/lib/prospectos/storage";
import { eliminarAnalisis, guardarAnalisis, useHistorial } from "@/lib/storage";
import type { AnalisisGuardado, NegocioInput, ResultadoAnalisis } from "@/lib/types";
import { FormularioNegocio } from "./formulario-negocio";
import { HistorialLista } from "./historial-lista";
import { InicioView } from "./inicio-view";
import { PanelResultado } from "./panel-resultado";
import { HistorialProspectosLista } from "./prospectar/historial-prospectos-lista";
import { ProspectarView } from "./prospectar/prospectar-view";
import { Sidebar, type Vista } from "./sidebar";

type TabHistorial = "analisis" | "prospectos";

interface Resultado {
  negocio: NegocioInput;
  resultado: ResultadoAnalisis;
  fecha: string;
}

export function Dashboard() {
  const historial = useHistorial();
  const prospectosGuardados = useProspectosGuardados();

  const [vista, setVista] = useState<Vista>("inicio");
  const [tabHistorial, setTabHistorial] = useState<TabHistorial>("analisis");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actual, setActual] = useState<Resultado | null>(null);
  const [iaDisponible, setIaDisponible] = useState<boolean | null>(null);

  useEffect(() => {
    let vigente = true;

    fetch("/api/status")
      .then((r) => r.json())
      .then((datos) => {
        if (vigente) setIaDisponible(Boolean(datos.ia));
      })
      .catch(() => {
        if (vigente) setIaDisponible(false);
      });

    return () => {
      vigente = false;
    };
  }, []);

  const analizar = useCallback(async (negocio: NegocioInput) => {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ negocio }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo generar el análisis.");
        return;
      }

      const fecha = new Date().toISOString();
      setActual({ negocio, resultado: datos.resultado, fecha });
      guardarAnalisis({
        id: crypto.randomUUID(),
        negocio,
        resultado: datos.resultado,
        fecha,
      });
    } catch {
      setError("No se pudo contactar al servidor. Verificá que la aplicación esté corriendo.");
    } finally {
      setCargando(false);
    }
  }, []);

  function abrirDelHistorial(entrada: AnalisisGuardado) {
    setActual({ negocio: entrada.negocio, resultado: entrada.resultado, fecha: entrada.fecha });
    setVista("nuevo");
  }

  function nuevoAnalisis() {
    setActual(null);
    setError(null);
  }

  function irAHistorial(tab: TabHistorial) {
    setTabHistorial(tab);
    setVista("historial");
    setActual(null);
  }

  const titulo =
    vista === "inicio"
      ? "Inicio"
      : vista === "nuevo"
        ? actual
          ? "Resultado del análisis"
          : "Nuevo análisis"
        : vista === "prospectar"
          ? "Prospectar clientes"
          : "Historial";

  const anchoCompleto = vista === "prospectar" || (vista === "historial" && tabHistorial === "prospectos");

  return (
    <div className="app">
      <Sidebar
        vista={vista}
        onCambiarVista={(v) => {
          setVista(v);
          if (v === "historial") setActual(null);
        }}
        totalHistorial={historial.length}
        iaDisponible={iaDisponible}
      />

      <main className="principal">
        <header className="topbar">
          <div>
            <h1 className="topbar-titulo">{titulo}</h1>
            <p className="topbar-sub">ZEK.WEBS · herramienta interna</p>
          </div>
        </header>

        <div className={`contenido${anchoCompleto ? " ancho-completo" : ""}`}>
          {vista === "inicio" && (
            <InicioView
              historial={historial}
              prospectos={prospectosGuardados}
              onIrANuevoAnalisis={() => setVista("nuevo")}
              onIrAProspectar={() => setVista("prospectar")}
              onAbrirHistorial={irAHistorial}
            />
          )}

          {vista === "nuevo" && !actual && (
            <FormularioNegocio
              cargando={cargando}
              deshabilitado={iaDisponible === false}
              onAnalizar={analizar}
            />
          )}

          {vista === "nuevo" && error && (
            <div className="aviso error anim-surgir">
              <AlertTriangle size={15} className="aviso-icono" />
              <span>{error}</span>
            </div>
          )}

          {vista === "nuevo" && cargando && (
            <div className="tarjeta" style={{ padding: "1.25rem" }}>
              <p className="rotulo carga-titulo" style={{ marginBottom: "0.875rem" }}>
                Analizando el negocio con IA
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="esqueleto" style={{ animationDelay: `${i * 0.09}s` }} />
                ))}
              </div>
            </div>
          )}

          {vista === "nuevo" && actual && !cargando && (
            <PanelResultado
              negocio={actual.negocio}
              resultado={actual.resultado}
              fecha={actual.fecha}
              onNuevoAnalisis={nuevoAnalisis}
            />
          )}

          {vista === "prospectar" && <ProspectarView iaDisponible={iaDisponible === true} />}

          {vista === "historial" && (
            <>
              <div className="pestanias" role="tablist">
                <button
                  type="button"
                  role="tab"
                  className="pestania"
                  aria-selected={tabHistorial === "analisis"}
                  onClick={() => setTabHistorial("analisis")}
                >
                  Análisis
                </button>
                <button
                  type="button"
                  role="tab"
                  className="pestania"
                  aria-selected={tabHistorial === "prospectos"}
                  onClick={() => setTabHistorial("prospectos")}
                >
                  Prospectos
                  {prospectosGuardados.length > 0 && (
                    <span style={{ marginLeft: "0.375rem", opacity: 0.7 }}>
                      {prospectosGuardados.length}
                    </span>
                  )}
                </button>
              </div>

              {tabHistorial === "analisis" ? (
                <HistorialLista
                  historial={historial}
                  onAbrir={abrirDelHistorial}
                  onEliminar={eliminarAnalisis}
                />
              ) : (
                <HistorialProspectosLista />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
