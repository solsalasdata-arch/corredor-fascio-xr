# Esqueleto Paramétrico de Remodelación Urbana — Corredor Av. Fascio

Experiencia WebXR / 3D interactiva del tramo real de **Av. Gdor. José María Fascio entre Av. Senador Pérez
y Balcarce** (sentido único Este → Oeste), con eje en el **Ascensor Urbano 2 (Gral. Lamadrid)** y las paradas en la vereda norte, San Salvador de Jujuy, con foco en **Transporte Educativo y Remodelación Urbana**.

Demo: https://solsalasdata-arch.github.io/corredor-fascio-xr/

Autora: Lic. Sol Brenda Salas.

Stack: Vite + React + TypeScript + Three.js (`@react-three/fiber`, `drei`, `postprocessing`, `xr`).

## Uso rápido

```bash
npm install
npm run dev       # desarrollo  → http://localhost:5173
npm run build     # compila a dist/
npm run preview   # sirve dist/ → http://localhost:4173
```

`dist/` es estático (base relativa `./`): se puede subir tal cual a cualquier hosting
(Vercel, Netlify, GitHub Pages, un servidor propio). **WebXR exige HTTPS** para entrar en VR
desde el Meta Quest (abrir el link en el navegador del casco → "Entrar en VR").

## AR en el celular (maqueta sobre la mesa, QR en la parada)

Página liviana en **`/ar/`** (demo: https://solsalasdata-arch.github.io/corredor-fascio-xr/ar/) que no carga la app 3D:
muestra la maqueta del tramo Senador Pérez → Lamadrid → parada principal a escala **1:200** (~70 cm) y la apoya
sobre una mesa, un banco o la vereda con la cámara del celular. Botones **Hoy / Propuesta**; `?estado=actual` abre "Hoy".

- **Android** (Chrome con ARCore): AR WebXR con etiquetas. **iPhone** (Safari): AR Quick Look. Sin instalar apps.
  Scene Viewer queda fuera a propósito: los GLB usan Draco y Scene Viewer no lo garantiza.
- Usa [`<model-viewer>`](https://modelviewer.dev) 4.4 y el decodificador Draco servidos desde `public/ar/vendor/` (sin CDN).
- Modelos: `public/ar/maqueta-propuesta.glb` y `maqueta-actual.glb` (~1–1,5 MB c/u, Draco). Se generan desde la misma escena:

```bash
npm run exportar-ar   # Vite + Chromium sin interfaz → hornea la escena en GLB (recorte y escala en src/ar/arConfig.ts)
npm run qr-ar         # QR + cartel A5 imprimible: public/ar/qr-ar.svg y public/ar/cartel-parada.svg
AR_URL=https://otro-dominio/ar/ npm run qr-ar   # si el sitio se publica en otra dirección
```

Volver a correr `exportar-ar` después de cambiar la escena, para que la maqueta del celular quede al día.
Los carteles de texto 3D (nombres de calles, pantalla de arribos) no viajan al GLB: en la página se reemplazan por etiquetas.

## Dos ediciones: comercial y pública de campaña

El mismo modelo 3D se publica con dos landings distintas, compiladas por separado:

| Edición | Para quién | Landing | Comandos | Salida |
|---|---|---|---|---|
| **Comercial** | Equipo de campaña / cliente | `src/components/LandingPage.tsx`: catálogo de visores, calculadora de inversión, honorarios en USD con cotización (dolarapi) | `npm run dev` · `npm run build` | `dist/` |
| **Pública de campaña** | Vecinos y prensa | `src/components/LandingCampana.tsx`: cómo está hoy, la propuesta y cómo recorrerla. **Sin precios, honorarios ni cotización** | `npm run dev:campana` · `npm run build:campana` · `npm run preview:campana` | `dist-campana/` |

La edición de campaña arranca desde `src/main-campana.tsx` (modo `campana` en `vite.config.ts`), así que su bundle
no incluye el código de la landing comercial ni las fotos de los visores. Las piezas compartidas viven en
`src/components/landingComun.tsx`, que no debe importar nada con precios. Para chequear antes de publicar:

```bash
npm run build:campana && grep -rlE "dolarapi|[Hh]onorario|[0-9] USD|[Cc]otizaci" dist-campana/assets || echo "OK: sin precios"
```

## AR en el celular (maqueta sobre la mesa, QR en la parada)

Página liviana en **`/ar/`** (demo: https://solsalasdata-arch.github.io/corredor-fascio-xr/ar/) que no carga la app 3D:
muestra la maqueta del tramo Senador Pérez → Lamadrid → parada principal a escala **1:200** (~70 cm) y la apoya
sobre una mesa, un banco o la vereda con la cámara del celular. Botones **Hoy / Propuesta**; `?estado=actual` abre "Hoy".

- **Android** (Chrome con ARCore): AR WebXR con etiquetas. **iPhone** (Safari): AR Quick Look. Sin instalar apps.
  Scene Viewer queda fuera a propósito: los GLB usan Draco y Scene Viewer no lo garantiza.
- Usa [`<model-viewer>`](https://modelviewer.dev) 4.4 y el decodificador Draco servidos desde `public/ar/vendor/` (sin CDN).
- Modelos: `public/ar/maqueta-propuesta.glb` y `maqueta-actual.glb` (~1–1,5 MB c/u, Draco). Se generan desde la misma escena:

```bash
npm run exportar-ar   # Vite + Chromium sin interfaz → hornea la escena en GLB (recorte y escala en src/ar/arConfig.ts)
npm run qr-ar         # QR + cartel A5 imprimible: public/ar/qr-ar.svg y public/ar/cartel-parada.svg
AR_URL=https://otro-dominio/ar/ npm run qr-ar   # si el sitio se publica en otra dirección
```

Volver a correr `exportar-ar` después de cambiar la escena, para que la maqueta del celular quede al día.
Los carteles de texto 3D (nombres de calles, pantalla de arribos) no viajan al GLB: en la página se reemplazan por etiquetas.

## Dónde se edita cada cosa

| Qué querés cambiar | Archivo |
|---|---|
| Encabezado institucional/campaña (`encabezado`), autora, colores | `src/config/propuestaConfig.ts` |
| Prender/apagar módulos 3D (`true`/`false`) | `propuestaConfig.modulosPropuesta` |
| Los 4 hotspots técnico-educativos y su posición | `propuestaConfig.beneficios` / `problemasEstadoActual` |
| Los 4 waypoints | `propuestaConfig.waypoints` |
| Líneas de la pantalla de arribos (frecuencia escolar, conexión Ascensor) | `propuestaConfig.lineasColectivo` |
| Nombres de calles y cartel del ascensor | `propuestaConfig.calles` / `nombreAscensor` |
| Tiempos del Modo Stand | `propuestaConfig.recorridoAutomatico` |
| Anchos de vereda, carriles, calle transversal | `src/config/trazado.ts` |
| Recorrido de la cámara cinemática | `src/three/navegacion/RecorridoAutomatico.tsx` |

## Estructura

```
src/
  config/           propuestaConfig.ts (central) · trazado.ts (geometría)
  store/            estado global (zustand): antes/después, modo, horario, módulos
  three/
    escena/         calle, fachadas, tránsito, iluminación/HDRI, elementos reutilizables
    estados/        EstadoActual.tsx · PropuestaRemodelada.tsx
    modulos/        RefugioInteligente · PantallaArribos · TotemSeguridad ·
                    DarsenaExclusiva · Accesibilidad · Arbolado
    navegacion/     peatón 1:1 · recorrido automático · orbital · waypoints
    xr/             origen VR (Meta Quest) y panel flotante
    Hotspots · Comparador · VistaTecnica (BIM) · PostEfectos (N8AO, bloom)
  ui/               interfaz HTML (conmutador, menús, tarjetas)
public/hdri         HDRI día, hora dorada y atardecer (Poly Haven, CC0)
public/fonts        Inter (OFL)
```

## Controles

- **Conmutador**: Estado Actual / Propuesta Remodelada / Comparar (barra para mover el corte). `Espacio` alterna.
- **Peatón 1:1**: arrastrar para mirar, WASD/flechas para caminar, Shift para correr; joystick en tablets.
- **Modo Stand**: cámara automática que alterna Antes/Después sola.
- **Maqueta**: órbita, zoom y desplazamiento. **Vista técnica BIM**: wireframe por fase y cotas.
- **Vistas rápidas**: teclas `1`–`4`.
- **Modo Render (Ocultar UI)**: botón superior o tecla `H`. Deja solo la escena 3D, con selector Día despejado / Hora dorada y botón **Capturar Render PNG** (descarga en 3840 px de ancho, sin interfaz; ancho editable en `escena.anchoCapturaPx`).
- **VR (Meta Quest)**: joystick izquierdo camina, derecho gira; gatillo para tocar botones y hotspots.
  En VR el "Recorrido automático" salta entre waypoints y alterna Antes/Después.

> Traza de 2 cuadras (Senador Pérez – Lamadrid en T – Balcarce) definida en `src/config/trazado.ts` (`CALLES`).
> Borde norte abierto sobre la barranca del Parque Xibi Xibi; el Ascensor Urbano 2 se modeló a partir de Street View
> (tótem grafito, explanada con bolardos, pórtico terracota y torre). Las medidas son aproximadas, no un relevamiento topográfico.
