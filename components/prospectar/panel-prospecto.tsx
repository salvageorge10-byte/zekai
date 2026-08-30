"use client";

import {
  AtSign,
  Bookmark,
  Check,
  Copy,
  Flame,
  Globe,
  Info,
  Lightbulb,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Sparkles,
  Star,
  Store,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { etiquetaRubro } from "@/lib/prospectos/rubros";
import { ETIQUETAS_NIVEL } from "@/lib/prospectos/scoring";
import { urlInstagram } from "@/lib/prospectos/social";
import { enlaceWhatsapp } from "@/lib/prospectos/telefono";
import type { EstadoProspecto, Investigacion, Prospecto, ProspectoGuardado } from "@/lib/prospectos/types";
import { AvatarNegocio, Dato, SelectorEstadoProspecto } from "./insignias";

const AJUSTES_ESTILO = [
  "más corto",
  "más largo",
  "más formal",
  "más casual",
  "más directo",
];

/** Lo que ya se generó en el panel antes de guardar, para no perderlo al guardar. */
export interface BorradorProspecto {
  mensaje: string | null;
  notas: string | null;
  investigacion: Investigacion | null;
}

interface Props {
  prospecto: Prospecto;
  guardado: ProspectoGuardado | undefined;
  onCerrar: () => void;
  onGuardar: (borrador: BorradorProspecto) => void;
  onCambiarEstado: (estado: EstadoProspecto) => void;
  onGuardarMensaje: (mensaje: string) => void;
  onGuardarNotas: (notas: string) => void;
  onGuardarInvestigacion: (investigacion: Investigacion) => void;
  onCrearWeb: (id: string) => void;
}

export function PanelProspecto({
  prospecto,
  guardado,
  onCerrar,
  onGuardar,
  onCambiarEstado,
  onGuardarMensaje,
  onGuardarNotas,
  onGuardarInvestigacion,
  onCrearWeb,
}: Props) {
  const [mensaje, setMensaje] = useState(guardado?.mensaje ?? "");
  const [notas, setNotas] = useState(guardado?.notas ?? "");
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const [investigacion, setInvestigacion] = useState<Investigacion | null>(guardado?.investigacion ?? null);
  const [investigando, setInvestigando] = useState(false);
  const [errorInvestigacion, setErrorInvestigacion] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  useEffect(() => {
    function alTeclado(evento: KeyboardEvent) {
      if (evento.key === "Escape") onCerrar();
    }
    window.addEventListener("keydown", alTeclado);
    return () => window.removeEventListener("keydown", alTeclado);
  }, [onCerrar]);

  const { texto: textoNivel } = ETIQUETAS_NIVEL[prospecto.scoring.nivel];
  const factoresQueSuman = prospecto.scoring.factores.filter((f) => f.puntos > 0);
  const factoresNeutros = prospecto.scoring.factores.filter((f) => f.puntos === 0);

  async function investigar() {
    setInvestigando(true);
    setErrorInvestigacion(null);

    try {
      const respuesta = await fetch("/api/prospect/investigar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prospecto }),
      });

      const datos = (await respuesta.json()) as { investigacion?: Investigacion; error?: string };

      if (!respuesta.ok || !datos.investigacion) {
        setErrorInvestigacion(datos.error ?? "No se pudo generar la investigación.");
        return;
      }

      setInvestigacion(datos.investigacion);
      if (guardado) onGuardarInvestigacion(datos.investigacion);
    } catch {
      setErrorInvestigacion("No se pudo contactar al servidor.");
    } finally {
      setInvestigando(false);
    }
  }

  async function generar(ajusteEstilo?: string) {
    setGenerando(true);
    setError(null);
    setCopiado(false);

    try {
      const respuesta = await fetch("/api/prospect/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prospecto,
          ajusteEstilo,
          mensajeActual: ajusteEstilo ? mensaje : undefined,
        }),
      });

      const datos = (await respuesta.json()) as { mensaje?: string; error?: string };

      if (!respuesta.ok || !datos.mensaje) {
        setError(datos.error ?? "No se pudo generar el mensaje.");
        return;
      }

      setMensaje(datos.mensaje);
      if (guardado) onGuardarMensaje(datos.mensaje);
    } catch {
      setError("No se pudo contactar al servidor.");
    } finally {
      setGenerando(false);
    }
  }

  async function copiar() {
    if (!mensaje) return;
    try {
      await navigator.clipboard.writeText(mensaje);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      setError("El navegador bloqueó el portapapeles. Seleccioná el texto y copialo a mano.");
    }
  }

  function alEditarMensaje(valor: string) {
    setMensaje(valor);
    if (guardado) onGuardarMensaje(valor);
  }

  const wa = enlaceWhatsapp(prospecto.telefonoInternacional);

  return (
    <>
      <button type="button" className="velo" aria-label="Cerrar panel" onClick={onCerrar} />

      <div
        className="panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Prospecto ${prospecto.nombre}`}
        tabIndex={-1}
        ref={panelRef}
      >
        <header className="panel-cabecera">
          <AvatarNegocio prospecto={prospecto} variante="panel" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 className="panel-titulo">{prospecto.nombre}</h2>
            <p className="panel-subtitulo">
              {etiquetaRubro(prospecto.rubro)}
              {prospecto.zona ? ` · ${prospecto.zona}` : ""}
              {prospecto.instagram ? ` · @${prospecto.instagram}` : ""}
            </p>
          </div>
          {!guardado && (
            <button
              type="button"
              className="btn btn-secundario btn-chico"
              onClick={() =>
                onGuardar({
                  mensaje: mensaje || null,
                  notas: notas || null,
                  investigacion,
                })
              }
            >
              <Bookmark size={13} />
              Guardar
            </button>
          )}
          <button type="button" className="btn-cerrar" onClick={onCerrar} aria-label="Cerrar">
            <X size={16} />
          </button>
        </header>

        <div className="panel-cuerpo">
          <section className="panel-seccion">
            <div className="marcador-score">
              <span className={`marcador-numero ${prospecto.scoring.nivel}`} aria-hidden="true">
                {prospecto.scoring.puntaje}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="marcador-nivel">{textoNivel}</p>
                <p className="marcador-sobre">{prospecto.scoring.puntaje} sobre 100 · Potencial ZEK</p>
                <div className="barra-score" style={{ marginTop: "0.5rem" }} role="img" aria-label={`Puntaje ${prospecto.scoring.puntaje} de 100`}>
                  <span
                    className={prospecto.scoring.nivel}
                    style={{ transform: `scaleX(${prospecto.scoring.puntaje / 100})` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {guardado && (
            <section className="panel-seccion">
              <h3 className="rotulo" style={{ marginBottom: 0 }}>
                Seguimiento
              </h3>
              <SelectorEstadoProspecto valor={guardado.estado} onCambiar={onCambiarEstado} />
              <textarea
                className="area-mensaje"
                style={{ minHeight: "76px", fontSize: "0.875rem" }}
                value={notas}
                placeholder="Notas: cuándo lo contactaste, qué te respondió…"
                onChange={(e) => setNotas(e.target.value)}
                onBlur={() => onGuardarNotas(notas)}
                aria-label="Notas de seguimiento"
              />
            </section>
          )}

          {guardado && (
            <section className="panel-seccion">
              <h3 className="bloque-titulo">
                <Globe size={14} />
                Sitio web con IA
              </h3>
              <p className="nota-generador">
                {guardado.sitio
                  ? "Ya generamos una web para este negocio, con todo lo que ya investigamos."
                  : "Genera una web completa para este negocio a partir de todos los datos reales de acá arriba."}
              </p>
              <button type="button" className="btn btn-primario" onClick={() => onCrearWeb(guardado.id)}>
                <Sparkles size={15} />
                {guardado.sitio ? "Abrir editor de sitio" : "Crear Web"}
              </button>
            </section>
          )}

          {/* ── ¿Por qué debería contactarlo? / Presencia web / Oportunidad ── */}
          <section className="panel-seccion">
            <h3 className="bloque-titulo">
              <Flame size={14} />
              ¿Por qué debería contactarlo?
            </h3>

            {!investigacion && !investigando && (
              <>
                <p className="nota-generador">
                  Cruza todos los datos reales que ya conseguimos de este negocio (Google/OpenStreetMap,
                  auditoría real del sitio, Instagram si lo publicó él mismo) para armar razones concretas.
                  No inventa nada que no esté acá arriba.
                </p>
                <button type="button" className="btn btn-primario" onClick={investigar}>
                  <Sparkles size={15} />
                  Investigar en profundidad
                </button>
              </>
            )}

            {investigando && (
              <div className="area-mensaje" aria-busy="true" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-low)" }}>
                <Loader2 size={14} className="girando" />
                Cruzando los datos del negocio…
              </div>
            )}

            {errorInvestigacion && (
              <p className="aviso error">
                <Info size={14} className="aviso-icono" />
                <span>{errorInvestigacion}</span>
              </p>
            )}

            {investigacion && !investigando && (
              <>
                <ul className="lista-vinetas">
                  {investigacion.razones.map((razon, i) => (
                    <li key={i} className="item-vineta">
                      {razon}
                    </li>
                  ))}
                </ul>

                <h3 className="bloque-titulo" style={{ marginTop: "0.75rem" }}>
                  <Globe size={14} />
                  Presencia web
                </h3>
                <p className="bloque-texto">{investigacion.presenciaWeb}</p>
                {prospecto.auditoria && prospecto.auditoria.problemas.length > 0 && (
                  <ul className="lista-vinetas">
                    {prospecto.auditoria.problemas.map((problema) => (
                      <li key={problema} className="item-vineta">
                        {problema}
                      </li>
                    ))}
                  </ul>
                )}

                <h3 className="bloque-titulo" style={{ marginTop: "0.75rem" }}>
                  <Lightbulb size={14} />
                  Oportunidad para Zek
                </h3>
                <p className="bloque-texto">{investigacion.oportunidad}</p>

                <div className="bloque-acciones">
                  <button type="button" className="btn btn-fantasma btn-chico" onClick={investigar}>
                    Volver a investigar
                  </button>
                </div>
              </>
            )}
          </section>

          <section className="panel-seccion">
            <h3 className="rotulo" style={{ marginBottom: 0 }}>
              Desglose del puntaje (automático)
            </h3>
            <div className="lista-factores">
              {factoresQueSuman.map((factor) => (
                <div className="factor" key={factor.etiqueta}>
                  <span className="factor-puntos">+{factor.puntos}</span>
                  <span>
                    <span className="factor-etiqueta">{factor.etiqueta}</span>
                    <span className="factor-detalle">{factor.detalle}</span>
                  </span>
                </div>
              ))}
              {factoresNeutros.map((factor) => (
                <div className="factor nulo" key={factor.etiqueta}>
                  <span className="factor-puntos">0</span>
                  <span>
                    <span className="factor-etiqueta">{factor.etiqueta}</span>
                    <span className="factor-detalle">{factor.detalle}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel-seccion">
            <h3 className="rotulo" style={{ marginBottom: 0 }}>
              Datos encontrados
            </h3>
            <div className="grilla-datos">
              <div className="dato-chip">
                <MapPin size={15} className="dato-chip-icono" />
                <span className="dato-chip-etiqueta">Dirección</span>
                <span className="dato-chip-valor"><Dato valor={prospecto.direccion} /></span>
              </div>

              {prospecto.telefono ? (
                wa ? (
                  <a className="dato-chip dato-chip-link" href={wa} target="_blank" rel="noopener noreferrer">
                    <Phone size={15} className="dato-chip-icono" />
                    <span className="dato-chip-etiqueta">WhatsApp</span>
                    <span className="dato-chip-valor">{prospecto.telefono}</span>
                  </a>
                ) : (
                  <div className="dato-chip">
                    <Phone size={15} className="dato-chip-icono" />
                    <span className="dato-chip-etiqueta">Teléfono</span>
                    <span className="dato-chip-valor">{prospecto.telefono}</span>
                  </div>
                )
              ) : (
                <div className="dato-chip dato-chip-vacio">
                  <Phone size={15} className="dato-chip-icono" />
                  <span className="dato-chip-etiqueta">Teléfono</span>
                  <span className="dato-chip-valor">No encontrado</span>
                </div>
              )}

              {prospecto.instagram ? (
                <a
                  className="dato-chip dato-chip-link"
                  href={urlInstagram(prospecto.instagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <AtSign size={15} className="dato-chip-icono" />
                  <span className="dato-chip-etiqueta">Instagram</span>
                  <span className="dato-chip-valor">@{prospecto.instagram}</span>
                </a>
              ) : (
                <div className="dato-chip dato-chip-vacio">
                  <AtSign size={15} className="dato-chip-icono" />
                  <span className="dato-chip-etiqueta">Instagram</span>
                  <span className="dato-chip-valor">No encontrado</span>
                </div>
              )}

              {prospecto.sitioWeb ? (
                <a className="dato-chip dato-chip-link" href={prospecto.sitioWeb} target="_blank" rel="noopener noreferrer">
                  <Globe size={15} className="dato-chip-icono" />
                  <span className="dato-chip-etiqueta">Sitio web</span>
                  <span className="dato-chip-valor">
                    {prospecto.sitioWeb.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                  </span>
                </a>
              ) : (
                <div className="dato-chip dato-chip-vacio">
                  <Globe size={15} className="dato-chip-icono" />
                  <span className="dato-chip-etiqueta">Sitio web</span>
                  <span className="dato-chip-valor">No tiene</span>
                </div>
              )}

              {prospecto.mapsUrl && (
                <a className="dato-chip dato-chip-link" href={prospecto.mapsUrl} target="_blank" rel="noopener noreferrer">
                  <Navigation size={15} className="dato-chip-icono" />
                  <span className="dato-chip-etiqueta">Maps</span>
                  <span className="dato-chip-valor">Ver ubicación</span>
                </a>
              )}

              {prospecto.rating != null && (
                <div className="dato-chip">
                  <Star size={15} className="dato-chip-icono" />
                  <span className="dato-chip-etiqueta">Google</span>
                  <span className="dato-chip-valor">
                    {prospecto.rating} · {prospecto.cantidadResenas ?? 0} reseñas
                  </span>
                </div>
              )}

              <div className="dato-chip">
                <Store size={15} className="dato-chip-icono" />
                <span className="dato-chip-etiqueta">Fuente</span>
                <span className="dato-chip-valor">
                  {prospecto.fuente === "google-places" ? "Google Places" : "OpenStreetMap"}
                </span>
              </div>
            </div>
          </section>

          <section className="panel-seccion">
            <h3 className="bloque-titulo">
              <MessageCircle size={14} />
              Mensaje sugerido
            </h3>

            {!mensaje && !generando && (
              <>
                <p className="nota-generador">
                  Genera un mensaje ofreciendo una web, usando solo los datos reales de acá arriba.
                  Nada se envía a ninguna plataforma: queda para copiar y mandar vos.
                </p>
                <button type="button" className="btn btn-primario" onClick={() => generar()}>
                  <Sparkles size={15} />
                  Generar mensaje
                </button>
              </>
            )}

            {generando && (
              <div className="area-mensaje" aria-busy="true" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-low)" }}>
                <Loader2 size={14} className="girando" />
                Escribiendo el mensaje…
              </div>
            )}

            {error && (
              <p className="aviso error">
                <Info size={14} className="aviso-icono" />
                <span>{error}</span>
              </p>
            )}

            {mensaje && !generando && (
              <>
                <textarea
                  className="area-mensaje"
                  value={mensaje}
                  onChange={(e) => alEditarMensaje(e.target.value)}
                  aria-label="Mensaje de contacto, editable"
                />

                <div className="chips-estilo">
                  {AJUSTES_ESTILO.map((ajuste) => (
                    <button
                      key={ajuste}
                      type="button"
                      className="chip-sugerencia"
                      onClick={() => generar(ajuste)}
                      disabled={generando}
                    >
                      {ajuste}
                    </button>
                  ))}
                </div>

                <div className="bloque-acciones">
                  <button type="button" className="btn btn-primario btn-chico" onClick={copiar}>
                    {copiado ? <Check size={14} /> : <Copy size={14} />}
                    {copiado ? "Copiado" : "Copiar mensaje"}
                  </button>
                  <button type="button" className="btn btn-fantasma btn-chico" onClick={() => generar()}>
                    Regenerar desde cero
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
