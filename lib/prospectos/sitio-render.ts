import { parTipografico, urlGoogleFonts } from "./sitio-fuentes";
import type { ParcheSitio } from "./sitio-ia";
import type { ModeloSitio } from "./types";

/**
 * Renderiza el HTML final de un sitio a partir del modelo. Es una función
 * pura y determinista — nunca la escribe la IA directamente. La IA solo
 * decide el CONTENIDO de cada sección (lib/prospectos/sitio-ia.ts); el shell
 * (tipografías, reset, animaciones de entrada, nav, responsive) siempre sale
 * de acá, así toda web generada arranca con una base técnica prolija sin
 * importar qué tan bien haya escrito HTML el modelo.
 *
 * Se usa tanto en el servidor (exportar/compartir) como en el cliente (vista
 * previa en el iframe): por eso no importa "server-only".
 */

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function css(modelo: ModeloSitio): string {
  const par = parTipografico(modelo.parPrimario);
  const p = modelo.paleta;

  return `
:root {
  --zw-fondo: ${p.fondo};
  --zw-superficie: ${p.superficie};
  --zw-texto: ${p.texto};
  --zw-texto-suave: ${p.textoSuave};
  --zw-acento: ${p.acento};
  --zw-acento-texto: ${p.acentoTexto};
  --zw-font-display: "${par.display}", Georgia, serif;
  --zw-font-cuerpo: "${par.cuerpo}", system-ui, sans-serif;
  --zw-radio: 14px;
  --zw-ease: cubic-bezier(0.22, 0.75, 0.3, 1);
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
body {
  margin: 0;
  background: var(--zw-fondo);
  color: var(--zw-texto);
  font-family: var(--zw-font-cuerpo);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
h1, h2, h3, h4 { font-family: var(--zw-font-display); line-height: 1.15; margin: 0 0 0.5em; color: var(--zw-texto); }
p { margin: 0 0 1em; color: var(--zw-texto-suave); }
img { max-width: 100%; display: block; }
a { color: inherit; }
button { font: inherit; }

.zw-container { max-width: 1180px; margin-inline: auto; padding-inline: 1.5rem; }
.zw-seccion { padding-block: clamp(2.75rem, 7vw, 6rem); }
.zw-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: clamp(1.5rem, 4vw, 3rem); align-items: center; }
.zw-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.5rem; }
.zw-img { width: 100%; border-radius: var(--zw-radio); object-fit: cover; }

.zw-boton {
  display: inline-flex; align-items: center; gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  border-radius: 99px;
  font-weight: 600;
  text-decoration: none;
  border: 1px solid transparent;
  cursor: pointer;
  transition: transform 0.15s var(--zw-ease), filter 0.15s var(--zw-ease);
}
.zw-boton:hover { transform: translateY(-1px); filter: brightness(1.06); }
.zw-boton-primario { background: var(--zw-acento); color: var(--zw-acento-texto); }
.zw-boton-secundario { background: transparent; border-color: currentColor; color: var(--zw-texto); }

.zw-nav {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between;
  padding: 1rem 1.5rem;
  background: color-mix(in srgb, var(--zw-fondo) 88%, transparent);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid color-mix(in srgb, var(--zw-texto) 10%, transparent);
}
.zw-nav-marca { font-family: var(--zw-font-display); font-weight: 600; font-size: 1.125rem; text-decoration: none; }
.zw-nav-links { display: flex; gap: 1.5rem; list-style: none; margin: 0; padding: 0; }
.zw-nav-links a { text-decoration: none; font-size: 0.9375rem; opacity: 0.85; }
.zw-nav-links a:hover { opacity: 1; }
.zw-nav-toggle { display: none; background: none; border: 0; cursor: pointer; color: var(--zw-texto); }

@media (max-width: 720px) {
  .zw-nav-links {
    position: absolute; top: 100%; left: 0; right: 0;
    flex-direction: column; gap: 0;
    background: var(--zw-fondo);
    border-bottom: 1px solid color-mix(in srgb, var(--zw-texto) 10%, transparent);
    max-height: 0; overflow: hidden;
  }
  .zw-nav-links.zw-abierto { max-height: 60vh; }
  .zw-nav-links a { display: block; padding: 0.875rem 1.5rem; }
  .zw-nav-toggle { display: block; }
}

.zw-reveal { opacity: 0; transform: translateY(14px); transition: opacity 0.6s var(--zw-ease), transform 0.6s var(--zw-ease); }
.zw-reveal.zw-visible { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) { .zw-reveal { opacity: 1; transform: none; transition: none; } }

.zw-footer { padding: 2.5rem 1.5rem; text-align: center; font-size: 0.8125rem; color: var(--zw-texto-suave); border-top: 1px solid color-mix(in srgb, var(--zw-texto) 10%, transparent); }
`;
}

function script(): string {
  return `
document.addEventListener("DOMContentLoaded", function () {
  var toggle = document.querySelector(".zw-nav-toggle");
  var links = document.querySelector(".zw-nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () { links.classList.toggle("zw-abierto"); });
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { links.classList.remove("zw-abierto"); });
    });
  }

  var reveals = document.querySelectorAll(".zw-reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("zw-visible"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    reveals.forEach(function (el) { obs.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("zw-visible"); });
  }
});
`;
}

function navHtml(modelo: ModeloSitio, nombreNegocio: string): string {
  const enlaces = modelo.secciones
    .filter((s) => s.titulo)
    .map((s) => `<li><a href="#${s.id}">${escaparHtml(s.titulo!)}</a></li>`)
    .join("");

  return `<header class="zw-nav">
  <a href="#" class="zw-nav-marca">${escaparHtml(nombreNegocio)}</a>
  <button class="zw-nav-toggle" aria-label="Abrir menú">☰</button>
  <ul class="zw-nav-links">${enlaces}</ul>
</header>`;
}

export interface OpcionesRender {
  /** Metadatos livianos para el <title>. */
  nombreNegocio: string;
}

export function renderizarSitio(modelo: ModeloSitio, opciones: OpcionesRender): string {
  const secciones = modelo.secciones
    .map(
      (s) =>
        `<section id="${s.id}" class="zw-seccion zw-seccion-${s.tipo} zw-reveal">${s.contenidoHtml}</section>`,
    )
    .join("\n");

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escaparHtml(opciones.nombreNegocio)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${urlGoogleFonts(parTipografico(modelo.parPrimario))}" rel="stylesheet">
<style>${css(modelo)}</style>
</head>
<body>
${navHtml(modelo, opciones.nombreNegocio)}
${secciones}
<footer class="zw-footer">Sitio de ${escaparHtml(opciones.nombreNegocio)} · hecho con ZEK.WEBS</footer>
<script>${script()}</script>
</body>
</html>`;
}

/**
 * Aplica un parche de edición sobre el modelo actual: reemplaza o agrega
 * solo las secciones que vinieron en el parche, borra las marcadas para
 * eliminar, y deja todo lo demás exactamente como estaba. Nunca regenera el
 * sitio entero — por eso el chat es barato y no pisa cambios anteriores.
 */
export function aplicarParche(modelo: ModeloSitio, parche: ParcheSitio): ModeloSitio {
  const aEliminar = new Set(parche.eliminarSecciones);
  const porId = new Map(modelo.secciones.map((s) => [s.id, s]));

  for (const seccion of parche.secciones) {
    porId.set(seccion.id, seccion);
  }
  for (const id of aEliminar) {
    porId.delete(id);
  }

  // Conserva el orden original; las secciones nuevas del parche van al final.
  const ordenOriginal = modelo.secciones.map((s) => s.id).filter((id) => !aEliminar.has(id));
  const idsNuevos = parche.secciones.map((s) => s.id).filter((id) => !ordenOriginal.includes(id));
  const ordenFinal = [...ordenOriginal, ...idsNuevos];

  return {
    parPrimario: parche.parTipografico ?? modelo.parPrimario,
    paleta: parche.paleta ?? modelo.paleta,
    secciones: ordenFinal.map((id) => porId.get(id)!).filter(Boolean),
    generadoEn: modelo.generadoEn,
    actualizadoEn: new Date().toISOString(),
  };
}
