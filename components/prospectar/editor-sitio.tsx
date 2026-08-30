"use client";

import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Info,
  Link2,
  Loader2,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { aplicarEdicionSitio } from "@/lib/prospectos/storage";
import { aplicarParche, renderizarSitio } from "@/lib/prospectos/sitio-render";
import type { MensajeChatSitio, ModeloSitio, Prospecto, ProspectoGuardado } from "@/lib/prospectos/types";

interface Props {
  prospecto: Prospecto;
  guardado: ProspectoGuardado;
  onCerrar: () => void;
}

const PATRON_PUBLICAR = /public|publish|vercel|desplegar|deploy|export/i;

function idMensaje(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

const INSTRUCCIONES_VERCEL = `Descargué el archivo HTML de tu sitio. Para publicarlo en Vercel:

1. Andá a vercel.com → "Add New" → "Project" → pestaña "Deploy without Git" (o arrastrá la carpeta en vercel.com/new).
2. Poné el archivo descargado en una carpeta y renombralo a index.html.
3. Arrastrá esa carpeta a Vercel. Sin configuración: es HTML estático puro.

También podés abrirlo directo con doble clic para verlo local antes de subirlo.`;

export function EditorSitio({ prospecto, guardado, onCerrar }: Props) {
  const [sitio, setSitio] = useState<ModeloSitio | null>(guardado.sitio ?? null);
  const [chat, setChat] = useState<MensajeChatSitio[]>(guardado.chatSitio ?? []);
  const [generando, setGenerando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [exportando, setExportando] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  const [linkCompartido, setLinkCompartido] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const chatRef = useRef<HTMLDivElement>(null);
  const generacionDisparada = useRef(false);

  useEffect(() => {
    function alTeclado(e: KeyboardEvent) {
      if (e.key === "Escape") onCerrar();
    }
    window.addEventListener("keydown", alTeclado);
    return () => window.removeEventListener("keydown", alTeclado);
  }, [onCerrar]);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [chat]);

  useEffect(() => {
    if (sitio || generacionDisparada.current) return;
    generacionDisparada.current = true;
    generar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function generar() {
    setGenerando(true);
    setError(null);

    try {
      const respuesta = await fetch("/api/prospect/site/generar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prospecto, investigacion: guardado.investigacion, notas: guardado.notas }),
      });
      const datos = (await respuesta.json()) as { modelo?: ModeloSitio; error?: string };

      if (!respuesta.ok || !datos.modelo) {
        setError(datos.error ?? "No se pudo generar el sitio.");
        return;
      }

      setSitio(datos.modelo);
      aplicarEdicionSitio(guardado.id, datos.modelo, []);
    } catch {
      setError("No se pudo contactar al servidor.");
    } finally {
      setGenerando(false);
    }
  }

  async function exportar(): Promise<Blob | null> {
    if (!sitio) return null;
    setExportando(true);
    setError(null);

    try {
      const respuesta = await fetch("/api/prospect/site/exportar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modelo: sitio, nombreNegocio: prospecto.nombre }),
      });

      if (!respuesta.ok) {
        const datos = await respuesta.json().catch(() => null);
        setError(datos?.error ?? "No se pudo exportar el sitio.");
        return null;
      }

      return await respuesta.blob();
    } catch {
      setError("No se pudo contactar al servidor.");
      return null;
    } finally {
      setExportando(false);
    }
  }

  function descargarBlob(blob: Blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${prospecto.nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function alExportar() {
    const blob = await exportar();
    if (blob) descargarBlob(blob);
  }

  async function alPrepararVercel() {
    const blob = await exportar();
    if (!blob) return;
    descargarBlob(blob);

    const ahora = new Date().toISOString();
    setChat((prev) => [...prev, { id: idMensaje(), rol: "ia", texto: INSTRUCCIONES_VERCEL, fecha: ahora }]);
    if (sitio) aplicarEdicionSitio(guardado.id, sitio, [{ id: idMensaje(), rol: "ia", texto: INSTRUCCIONES_VERCEL, fecha: ahora }]);
  }

  async function alCompartir() {
    if (!sitio) return;
    setCompartiendo(true);
    setError(null);

    try {
      const respuesta = await fetch("/api/prospect/site/compartir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modelo: sitio, nombreNegocio: prospecto.nombre }),
      });
      const datos = (await respuesta.json()) as { url?: string; error?: string };

      if (!respuesta.ok || !datos.url) {
        setError(datos.error ?? "No se pudo generar el link.");
        return;
      }

      setLinkCompartido(datos.url);
    } catch {
      setError("No se pudo contactar al servidor.");
    } finally {
      setCompartiendo(false);
    }
  }

  async function copiarLink() {
    if (!linkCompartido) return;
    try {
      await navigator.clipboard.writeText(linkCompartido);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // Sin acceso al portapapeles: el link ya está a la vista para copiarlo a mano.
    }
  }

  function abrirEnPestania() {
    if (!sitio) return;
    const html = renderizarSitio(sitio, { nombreNegocio: prospecto.nombre });
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  async function enviarMensaje() {
    const texto = mensaje.trim();
    if (!texto || !sitio || enviando) return;

    setMensaje("");
    setError(null);

    const mensajeUsuario: MensajeChatSitio = { id: idMensaje(), rol: "usuario", texto, fecha: new Date().toISOString() };
    setChat((prev) => [...prev, mensajeUsuario]);

    if (PATRON_PUBLICAR.test(texto)) {
      await alPrepararVercel();
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch("/api/prospect/site/editar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modelo: sitio, instruccion: texto, prospecto }),
      });
      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.parche) {
        const textoError = datos.error ?? "No se pudo aplicar el cambio.";
        setError(textoError);
        return;
      }

      const nuevoModelo = aplicarParche(sitio, datos.parche);
      const mensajeIa: MensajeChatSitio = {
        id: idMensaje(),
        rol: "ia",
        texto: datos.parche.respuesta,
        fecha: new Date().toISOString(),
      };

      setSitio(nuevoModelo);
      setChat((prev) => [...prev, mensajeIa]);
      aplicarEdicionSitio(guardado.id, nuevoModelo, [mensajeUsuario, mensajeIa]);
    } catch {
      setError("No se pudo contactar al servidor.");
    } finally {
      setEnviando(false);
    }
  }

  const htmlPreview = sitio ? renderizarSitio(sitio, { nombreNegocio: prospecto.nombre }) : "";

  return (
    <div className="editor-sitio-overlay">
      <header className="editor-sitio-topbar">
        <div style={{ minWidth: 0 }}>
          <p className="editor-sitio-titulo">✨ {prospecto.nombre}</p>
          <p className="editor-sitio-subtitulo">Web generada con IA · datos reales de este negocio</p>
        </div>
        <div className="editor-sitio-acciones">
          <button type="button" className="btn btn-fantasma btn-chico" onClick={abrirEnPestania} disabled={!sitio}>
            <ExternalLink size={13} />
            Vista previa
          </button>
          <button type="button" className="btn btn-secundario btn-chico" onClick={alExportar} disabled={!sitio || exportando}>
            {exportando ? <Loader2 size={13} className="girando" /> : <Download size={13} />}
            Exportar HTML
          </button>
          <button type="button" className="btn btn-secundario btn-chico" onClick={alCompartir} disabled={!sitio || compartiendo}>
            {compartiendo ? <Loader2 size={13} className="girando" /> : <Link2 size={13} />}
            Compartir en mi red
          </button>
          <button type="button" className="btn btn-primario btn-chico" onClick={alPrepararVercel} disabled={!sitio || exportando}>
            <Sparkles size={13} />
            Preparar para Vercel
          </button>
          <button type="button" className="btn-cerrar" onClick={onCerrar} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>
      </header>

      {linkCompartido && (
        <div className="aviso anim-surgir" style={{ margin: "0.75rem 1rem 0" }}>
          <Info size={14} className="aviso-icono" />
          <span style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            Link en tu red local: <code>{linkCompartido}</code>
            <button type="button" className="btn btn-fantasma btn-chico" onClick={copiarLink}>
              {copiado ? <Check size={12} /> : <Copy size={12} />}
              {copiado ? "Copiado" : "Copiar"}
            </button>
          </span>
        </div>
      )}

      {error && (
        <div className="aviso error anim-surgir" style={{ margin: "0.75rem 1rem 0" }}>
          <Info size={14} className="aviso-icono" />
          <span>{error}</span>
        </div>
      )}

      <div className="editor-sitio-cuerpo">
        <div className="editor-sitio-preview">
          {generando && (
            <div className="editor-sitio-cargando">
              <Loader2 size={22} className="girando" />
              <p>Diseñando la web de {prospecto.nombre}…</p>
              <p className="campo-nota">Puede tardar un minuto — es una sola generación, no se repite.</p>
            </div>
          )}
          {!generando && sitio && (
            <iframe title={`Vista previa — ${prospecto.nombre}`} srcDoc={htmlPreview} className="editor-sitio-iframe" />
          )}
          {!generando && !sitio && (
            <div className="editor-sitio-cargando">
              <p>{error ? "No se pudo generar la web." : "No se pudo generar la web todavía."}</p>
              <button type="button" className="btn btn-primario btn-chico" onClick={generar}>
                Reintentar
              </button>
            </div>
          )}
        </div>

        <aside className="editor-sitio-chat">
          <p className="rotulo" style={{ padding: "0.75rem 0.875rem 0" }}>
            Chat de edición
          </p>
          <div className="editor-sitio-mensajes" ref={chatRef}>
            {chat.length === 0 && (
              <p className="nota-generador" style={{ padding: "0 0.875rem" }}>
                Pedime cambios en criollo: "hacé el hero más premium", "sacá la sección de reseñas", "agregá los
                horarios", "cambiá el color". También podés decir "preparalo para publicar".
              </p>
            )}
            {chat.map((m) => (
              <div key={m.id} className={`mensaje-chat mensaje-chat-${m.rol}`}>
                {m.texto}
              </div>
            ))}
            {enviando && (
              <div className="mensaje-chat mensaje-chat-ia">
                <Loader2 size={13} className="girando" /> Aplicando el cambio…
              </div>
            )}
          </div>
          <form
            className="editor-sitio-form"
            onSubmit={(e) => {
              e.preventDefault();
              enviarMensaje();
            }}
          >
            <input
              className="entrada"
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              placeholder="Pedí un cambio…"
              disabled={!sitio || enviando}
            />
            <button type="submit" className="btn btn-primario btn-chico" disabled={!sitio || enviando || !mensaje.trim()}>
              <Send size={14} />
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
