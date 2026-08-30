# ZEK AI

Herramienta interna de ZEK.WEBS con dos flujos:

- **Nuevo análisis**: cargás los datos de un negocio a mano y la IA genera análisis, propuesta comercial y material de contacto.
- **Prospectar clientes**: buscás negocios reales por rubro y ciudad, les calculamos un puntaje de potencial y les generás un mensaje de contacto.

## Arrancar

```bash
npm install
cp .env.example .env.local
```

Completá `GROQ_API_KEY` en `.env.local` (gratis, sin tarjeta, en https://console.groq.com/keys). Sin esa key la app levanta igual — "Analizar" y "Generar mensaje" quedan deshabilitados, pero buscar prospectos y calcular su potencial funciona de todas formas, porque eso no usa IA. No hay un modo "plantilla" para el texto: el análisis y los mensajes tienen que salir de un modelo real.

```bash
npm run dev
```

Abrir `http://localhost:3000`.

## Cómo funciona

### Nuevo análisis

1. Cargás a mano los datos del negocio: nombre, Instagram (si lo tenés), tipo de negocio e información adicional.
2. Al tocar "Analizar", `/api/analyze` arma una ficha con esos datos y se la manda a la IA (Groq) con un system prompt que le prohíbe inventar nada que no esté en la ficha.
3. El modelo devuelve un JSON con las 7 salidas: análisis, problemas, tipo de web recomendada, servicios de ZEK, propuesta comercial, mensaje para Instagram y 3 ideas de contenido.
4. El resultado se guarda en el historial local del navegador (`localStorage`).

### Prospectar clientes

1. Elegís rubro, ciudad/zona y cantidad de resultados.
2. `/api/prospect/search` busca negocios reales (Google Places si configuraste `GOOGLE_MAPS_API_KEY`, si no OpenStreetMap gratis), abre el sitio de cada uno para auditarlo de verdad (HTTPS, responsive, si es un constructor gratuito) y calcula un **Potencial ZEK de 0 a 100 determinista** — no lo calcula la IA, para que el mismo negocio siempre dé el mismo puntaje y las razones sean auditables.
3. Seleccionás los que te interesan y los guardás en el Historial, con un estado de seguimiento: Nuevo, Para contactar, Contactado, Respondió, Cliente.
4. Por cada prospecto podés generar un mensaje de contacto (solo con datos reales), ajustarle el estilo (más corto, más formal, etc.) o editarlo a mano antes de copiarlo.

No hay acceso a seguidores/seguidos de Instagram ni a la relación "nos sigue / lo seguimos": el API oficial de Instagram no expone eso para ninguna cuenta, y no se usa scraping ni métodos no oficiales.

## Estructura

```
app/
  page.tsx                  Monta el dashboard
  layout.tsx                 Tipografías y metadata
  globals.css                 Sistema visual (paleta, tipografía, componentes)
  api/analyze/route.ts        Recibe el negocio, llama a la IA, devuelve el análisis
  api/status/route.ts         Le dice al sidebar qué servicios están configurados
  api/prospect/search/        Busca negocios, audita sitios, calcula potencial
  api/prospect/message/       Genera/ajusta el mensaje de contacto de un prospecto
  api/prospect/photo/         Proxy de fotos de Google Places (la key no sale del server)
components/
  dashboard.tsx                Orquesta las 3 vistas y el estado de pantalla
  sidebar.tsx                   Navegación + estado de la IA
  formulario-negocio.tsx        Formulario de "Nuevo análisis"
  panel-resultado.tsx           Las 7 secciones del resultado, con copiar al portapapeles
  historial-lista.tsx           Lista de análisis guardados
  prospectar/                   Buscador, tarjetas, panel de detalle y mensaje, historial de prospectos
lib/
  types.ts / ai.ts / storage.ts       Modelo de datos, IA y persistencia de "Nuevo análisis"
  prospectos/                          Modelo de datos, scoring, providers, IA y persistencia de "Prospectar"
```

## Qué hace cada pieza, en criollo

- **`lib/ai.ts`** y **`lib/prospectos/mensajes.ts`** son los únicos lugares que tocan la API de Groq. Corren solo en el servidor (`import "server-only"`), así que la key nunca llega al navegador.
- **`lib/prospectos/scoring.ts`** calcula el Potencial ZEK con reglas fijas (sin web, web deficiente, Instagram, reseñas, contacto, rubro) — la IA no interviene ahí, para que el orden de la grilla sea confiable.
- **`lib/prospectos/site-audit.ts`** abre de verdad el sitio de cada prospecto para ver si responde, es HTTPS y está adaptado a celulares, en vez de suponerlo.
- **`lib/prospectos/providers/`** busca negocios reales: Google Places si hay key, OpenStreetMap si no.
- **`lib/storage.ts`** y **`lib/prospectos/storage.ts`** guardan el historial y los prospectos en `localStorage` con el patrón de "external store" de React: sin desajuste de hidratación, y sincronizado solo si tenés la app abierta en dos pestañas.
- **`components/dashboard.tsx`** es el único componente con estado de pantalla. Los demás son controlados por props.

## Sobre Instagram

ZEK AI no tiene acceso automático a Instagram: no hay scraping ni API de terceros conectada para buscar cuentas ajenas ni para ver seguidores/seguidos. Todo Instagram que aparece en la app es un handle que el propio negocio publicó en su sitio web, o el que cargaste a mano en "Nuevo análisis". Si no tenés datos reales, mejor dejar el campo vacío antes que dejar que la IA adivine.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Corre el build |
| `npm run lint` | ESLint |

## Próximos pasos (diseño)

Esta es la versión funcional. Quedan pendientes, para cuando quieras pulir el diseño:
- Animaciones de entrada más elaboradas (stagger por bloque/tarjeta).
- Un estado de carga más "vivo" (progreso simulado en vez de solo esqueletos).
- Búsqueda paralela de varias ciudades a la vez en "Prospectar".
