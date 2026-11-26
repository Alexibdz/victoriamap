<!--
  NOTA PARA AGENTES DE IA (Copilot, Claude, Codex, Cursor, etc.):
  - Antes de tocar el proyecto, leé .github/copilot-instructions.md (reglas, arquitectura, qué no romper
    y por qué se tomó cada decisión).
  - No cambies las restricciones (sitio estático, sin base de datos, sin frameworks) sin que lo pida el dueño.
  - No publiques (vercel --prod) ni hagas push por tu cuenta: el dueño revisa en localhost (npm run dev).
  - No hay pruebas automáticas (el dueño las pidió fuera): se revisa a mano en `npm run dev`.
  - OBLIGATORIO: documentá lo que se hizo (no los pedidos ni los prompts) en .github/copilot-instructions.md
    y README.md, para que el dueño, cuando retome el proyecto, pueda ver qué se hizo y por qué.
-->

# Instrucciones del proyecto: Calles de Victoria

Mapa web que muestra las calles de **asfalto** y de **tierra** de Victoria (Entre Ríos, Argentina)
sobre Leaflet. Funciona como expositor: sitio estático publicado en Vercel, **sin base de datos**.

- Producción: https://victoriamap.vercel.app

## Si sos un agente de IA (leé esto primero)

1. Leé este archivo entero antes de cambiar nada: ahí está por qué el proyecto es así.
2. Respetá "Qué tiene que seguir funcionando" y "Restricciones". Si un pedido las contradice, avisá y preguntá.
3. Al terminar: se probó a mano en compu y a ancho de celular, y queda corriendo en `npm run dev` para que lo revise
   el dueño. **No publiques ni hagas push** salvo que el dueño lo pida explícitamente para ese cambio.
4. **Documentá lo que hiciste** (esto es obligatorio, no opcional) en este archivo y en el `README.md`:
   - Qué se hizo, qué se decidió y **por qué**, y las precauciones que deje (problemas encontrados, cosas que no hay
     que romper). Breve y en el lugar que corresponda (la sección de la función, "Cuidado con", etc.).
   - **No se documentan los pedidos ni los prompts** (nada de citas de lo que se pidió): solo lo que se hizo.
   - No hay carpeta `docs/` ni bitácoras por sesión (el dueño las sacó).
   - Así el dueño (y cualquier otro agente) puede retomar el proyecto y entender las decisiones tomadas.
5. Pasale esta misma regla a cualquier otro agente o persona con la que trabajes en el proyecto.

## Qué tiene que seguir funcionando

1. Mostrar u ocultar la capa de asfalto (`public/data/asfalto.geojson`).
2. Mostrar u ocultar la capa de tierra (`public/data/tierra.geojson`).
3. Mostrar el conteo de **calles** de cada capa (nombres distintos; una calle con cuadras de los dos tipos
   cuenta en las dos), además de km, cuadras y desglose verificada/satelital. La barra de proporción va por km.
4. **Expositor (por defecto)**: no hay selección. Las calles no son clicables y no existe la sección Selección.
   Se consulta con el **buscador** (punto 7). **Modo edición**: la URL con `?editar`
   (p. ej. `http://127.0.0.1:5173/?editar`) muestra la sección Selección, mover/pintar, deshacer, Cambios y
   descargas. Sin `?editar` se ignoran los cambios guardados en el navegador: siempre se ven los datos publicados.
5. Capa **Sin clasificar** (`public/data/sin-clasificar.geojson`): cuadras de OpenStreetMap que no están en
   ningún archivo (p. ej. Suipacha). **Solo existe en modo edición** (`?editar`): ahí se ve en gris punteado,
   se selecciona y se **pinta** como asfalto o tierra; desde ese momento es un tramo normal de esa capa.
   En el expositor no se dibuja y **no tiene tarjeta ni interruptor** (el dueño la pidió fuera del panel).
   **Panel** (rediseño del 21/11): **chips de capas** siempre visibles (Asfalto N · Tierra N · ✓/○
   Verificadas) y una **tarjeta**: encabezado "Calles de Victoria" con subtítulo "Asfalto y tierra · ━ verificada
   ┅ satelital" (la leyenda reemplazó a "Entre Ríos") y botón ⌃/⌄. **Arranca cerrado** con el **gráfico** (barra por
   longitud, "N % asfaltado" / "N % de tierra" y "Relevamiento realizado hasta el …"). **Abierto** agrega el
   **buscador** y la línea de **créditos** de OSM/Esri (`abrirBusqueda()`; el foco va al campo solo con mouse, en
   celular no, para que el teclado no aplaste el panel). Sugerencias desde la 2.ª letra, hasta 8 (`sugerirCalles()`).
   **Compu ≥ 1024 px ("opción 3b")**: un **solo panel fijo abajo al centro, sin desplegable** (`width: min(1120px,
   100% - 160px)`, degradé de 170 px detrás, IBM Plex Sans/Mono de Google Fonts): fila 1 = título + "N calles" · buscador
   de 300 px · **barra-filtro** (dos botones con ancho según el % por longitud, calculado; cada uno prende o apaga su capa,
   `aria-pressed`) · botón ○/✓ Verificadas; fila 2 = pie con ayuda, leyenda, "Relevamiento hasta el 16 nov 2026" y
   créditos. Chips y ⌃/⌄ se ocultan. Son los **mismos elementos** del panel de celular reubicados con grid
   (`display: contents`), más `.subtitulo-escritorio`, `.verificadas-escritorio` y `.pie-escritorio`; `ajustarPanelAncho()`
   cambia lo que depende del ancho. **Tablet 721–1023 px**: el dock anterior (título a la izquierda y gráfico a la derecha);
   tema y fondo **abajo a la derecha** con menús que abren hacia arriba; "Ver toda la ciudad" centra la ciudad en
   toda la pantalla (`relleno(true)`). **Celular**: panel flotante abajo con degradé detrás, tema y fondo arriba a la
   izquierda; si falta alto (teclado), la tarjeta se desplaza en vez de recortarse. Escala debajo del botón de
   centrar (`.escala-flotante`). Sin "i" sobre el mapa, sin botón de volver ni interruptor de nombres.
   Controles flotantes: arriba a la derecha "Ver toda la ciudad" (botón redondo, solo ícono) y el zoom; **arriba a la
   izquierda** del mapa (en compu, justo a la derecha del panel) el **menú de tema** y debajo el **menú de fondo**
   (ícono de mapa: Gris / Color / Satélite). La **escala** es una píldora debajo del botón de centrar el mapa. **Zoom suave**: los botones + y − vuelan medio segundo (`zoomSuave()`), y la rueda o el
   pellizco avanzan de a cuartos de nivel (`zoomSnap: 0.25`, `wheelPxPerZoomLevel: 120`).
6. **Nombres de calles** escritos sobre la calle pintada (desde el zoom más alejado), **siempre activados**: no hay
   interruptor (pedido del dueño).
13. **"Solo calles verificadas"** (chip "Verificadas", apagado por defecto, se recuerda): oculta las cuadras satelitales del mapa, y los
    conteos, porcentajes, nombres y "Toda la calle" pasan a considerar solo lo que se ve (`filtrado()` / `seVe()`).
7. **Buscador** de calle y altura ("Laprida 450"): ubica la dirección con un pin, resalta la cuadra y dice si es de
   asfalto o de tierra. Con solo el nombre resalta la calle entera. La búsqueda se puede limpiar, compartir mediante
   URL y cargar con `?q=...`; el control **Ver toda la ciudad** vuelve al encuadre general. La numeración
   **no se dibuja en el mapa** (pedido explícito): solo la usa el buscador.
8. Fondo **Gris | Color | Satélite**: menú redondo con ícono de mapa, debajo del botón de tema (ya no está en el panel).
9. **Zoom entre 15 y 18** (escala de 300 m a 50 m) en compu, y **entre 14 y 18** (500 m a 50 m) en celular (≤ 720 px);
   la vista inicial es la más alejada. El mapa **no se puede llevar a más de 5 km** del área de los datos.
10. **Portada (landing)** en `index.html`; el mapa está en `mapa.html`, pero la URL es **`/mapa`** (sin `.html`:
    `cleanUrls` en `vercel.json` y `scripts/serve.mjs` hace lo mismo; `/mapa.html` redirige). Los enlaces internos van a `mapa`. En compu la portada ocupa **exactamente la
    pantalla, sin scroll** (probado a 1440×900, 1366×768 y 1280×720); en celular se desplaza y el botón
    **"Ver el mapa" queda en el medio** de la primera pantalla. Explica el proyecto, cómo se hizo y el trabajo
    colaborativo (logos, alumnos, IA). Las cifras (calles y % por longitud) se calculan con los GeoJSON y de fondo se dibujan las calles reales.
    La superficie (**12–15 km² de ciudad**, Victoria con los alrededores sobre las rutas) es una **estimación fija del
    dueño** en `index.html`: no se calcula (las cuadras relevadas cubren ~6,9 km²; se quitó "139,9 km relevados").
    Los enlaces viejos a la raíz con `?q=` o `?editar` se redirigen a `mapa`.
    **Estética de la portada** (26/11): **plana y sin "brillos"** (nada de degradés, vidrio, auroras ni
    resplandores: el dueño no quiere que "parezca IA"), en **azules** (asfalto azul, tierra **celeste solo en la
    portada**; en el mapa sigue naranja), IBM Plex Sans/Mono. El **plano real de la ciudad va de fondo, detrás del
    botón** (el dueño lo quiere ahí, no en un recuadro aparte), con coordenadas, leyenda y escala calculadas en los
    bordes. Secciones numeradas 01–03 separadas por líneas. CSS escrito **primero para celular**. La meta
    `theme-color` toma `data-claro` / `data-oscuro` (lo aplica `tema.js`).
    **"Ver el mapa" hace zoom**: el plano de fondo se agranda hacia el **centro de Victoria** (×9 en **0,4 s**,
    redibujado en cada cuadro con `pintarZoom()`), los textos se desvanecen y se abre `/mapa` (`irAlMapa()` en
    `landing.js`). El **mapa hace el efecto opuesto**: se ve como si arrancara en zoom 18 (escala ~50 m) y se alejara en
    1 s hasta la vista inicial de compu o celular (`LLEGADA_CON_ZOOM` + `entrarDesdePortada()` en `app.js`, avisado por
    la portada con `sessionStorage` `victoriamap:entrada-zoom`). **Leaflet no se mueve** (animarlo iba a tirones): el
    mapa ya está en la vista final y se anima una copia liviana (canvas `.entrada-zoom` con 4 `Path2D` + escala CSS
    del fondo) que se saca al terminar. Sin efecto con "reducir movimiento", con `?q=`, al entrar directo o
    al abrir en otra pestaña; `pageshow` restablece la portada al volver con "Atrás".
11. **Tema claro / oscuro** en las dos páginas: por defecto **automático** (según el dispositivo). El selector es
    **un solo botón redondo** con el ícono de la opción elegida; al tocarlo se despliegan Automático / Claro /
    Oscuro (`public/tema.js` + `public/tema.css`). Va **arriba a la izquierda** en las dos páginas; en el mapa, al lado del panel
    (no dentro del panel: el panel recorta su contenido). Los menús flotantes son genéricos (`.menu-flotante`,
    `.menu-boton`, `.menu-opciones`); el de fondo usa el mismo componente y sus opciones llevan `data-accion="fondo"`. Con tema oscuro el fondo Gris del mapa pasa a gris oscuro.
12. **Animaciones** suaves en todo el sitio, y **ninguna** si el dispositivo pide "reducir movimiento"
    (`prefers-reduced-motion`): en CSS hay un bloque que las anula y en JS se consulta `movimientoReducido()`.

Extras ya implementados: selección múltiple (Shift/Ctrl+clic o el interruptor **Varias**), botón **Toda la calle**
(selecciona todas las cuadras con el mismo nombre), deshacer (Ctrl+Z y botón en el aviso), restablecer,
"Ver en el mapa" de los cambios, descarga de los GeoJSON, persistencia en `localStorage`, fondo Mapa/Satélite,
ancho de calle según el zoom y diseño para móvil. La sección **Cambios** (deshacer, restablecer, descargas)
solo aparece cuando hay algo movido o pintado.

En la interfaz se habla de **calles** y **cuadras**, nunca de "tramos" ni de ids (el usuario los pidió fuera).

## Restricciones (no cambiarlas sin acordarlo con el equipo)

- **Sitio estático**: HTML + CSS + JavaScript sin framework, sin bundler y sin dependencias de npm.
  No agregar React, Vite, TypeScript, Tailwind, etc.
- **Sin backend ni base de datos**: no agregar funciones serverless, APIs ni almacenamiento externo.
  Los cambios viven en el navegador (`localStorage`) y se "oficializan" descargando los GeoJSON y
  reemplazando los de `public/data/`.
- **Nada se publica sin revisión en localhost.** No correr `vercel --prod` ni hacer push a la rama de
  producción por cuenta propia: se entrega el cambio funcionando en `npm run dev` y el dueño lo audita y publica.
- **Leaflet 1.9.4** desde unpkg con hash SRI (`integrity`) en `public/mapa.html`. Si cambia la versión,
  recalcular el hash: `curl -s URL | openssl dgst -sha256 -binary | openssl base64 -A`.
- **Vercel** publica solo `public/` (`vercel.json` → `outputDirectory`). No hay paso de build.
- Node ≥ 22 solo se usa para los scripts locales (`scripts/`).
- **No hay pruebas automáticas**: el dueño pidió quitarlas (gastaban tiempo y tokens). No las vuelvas a agregar sin que lo pida.
- La app no consulta OpenStreetMap en vivo: los nombres y las calles faltantes se calculan con los scripts
  y quedan en los GeoJSON.

## Archivos

| Ruta | Qué es |
|---|---|
| `public/index.html` | Portada (landing): presentación del proyecto y botón "Ver el mapa". No carga Leaflet |
| `public/landing.css`, `public/landing.js` | Estilos de la portada; cifras y dibujo de las calles de fondo (canvas) |
| `public/tema.js`, `public/tema.css` | Tema claro/oscuro compartido: pone `<html data-tema>`, guarda la elección, emite `cambio-tema` y maneja el botón redondo con su menú |
| `public/mapa.html` | El mapa: estructura del panel y carga de Leaflet |
| `public/img/` | Logos del Instituto Superior "Gaspar L. Benavento" y de la E.E.T. N° 1 |
| `public/app.js` | Toda la lógica: carga, mapa, selección, mover/pintar, deshacer, nombres, persistencia, panel |
| `public/styles.css` | Estilos; variables de color en `:root`, modo oscuro y móvil (≤ 720 px) |
| `public/data/asfalto.geojson`, `tierra.geojson` | Las dos capas publicadas (lo que ve la gente) |
| `public/data/sin-clasificar.geojson` | Cuadras de OSM sin capa, para pintar (generado) |
| `dataset/ASFALTO-*/`, `dataset/TIERRA-*/` | GeoJSON originales exportados de uMap: `CAPA-FUENTE/zona_x.geojson` |
| `dataset/osm-calles.geojson` | Extracto de calles de OpenStreetMap del área (nombre, tipo, nodos). © OSM, ODbL |
| `public/data/alturas.json` | Números de casa de OSM `[lon, lat, número, calle]`; lo usa el buscador (se baja en la primera búsqueda con número) |
| `scripts/build-data.mjs` | Une `dataset/` en asfalto/tierra (asigna `id`, `zona`, `fuente`; corrige longitudes) |
| `scripts/osm-calles.mjs` | Descarga `dataset/osm-calles.geojson` desde Overpass (necesita red) |
| `scripts/osm-alturas.mjs` | Descarga `public/data/alturas.json` (`--desde archivo.json` si Overpass está caído) |
| `scripts/overpass.mjs` | Consulta a Overpass con reintentos y espejos, compartida por los dos scripts de OSM |
| `scripts/sin-clasificar.mjs` | Genera `sin-clasificar.geojson`: cuadras de OSM que ningún tramo cubre |
| `scripts/nombres.mjs` | Agrega `nombre` a los tramos de los 3 archivos (en el lugar, no pisa cambios) |
| `scripts/geo.mjs` | Geometría compartida por los scripts |
| `scripts/serve.mjs` | Servidor estático local sin dependencias |
| `vercel.json` | Configuración de Vercel |

## Modelo de datos

- Cada archivo es un `FeatureCollection` de `LineString` (y alguna `MultiLineString`). Cada feature es un
  **tramo**, casi siempre una cuadra (mediana ≈ 95 m).
- La **capa es el archivo** donde está el feature: no existe una propiedad `capa`.
- Propiedades de cada tramo:
  - `id`: **único entre los tres archivos**. Es la clave de todo (selección, `localStorage`, exportación).
    Los del dataset son números (1…1409); los de sin clasificar son textos estables `osm-<way>-<n>`
    (calle de OSM y número de cuadra) u `osm-<way>-<n>-<r>` si de esa cuadra falta solo una parte.
  - `nombre`: nombre de la calle según OSM (lo pone `nombres.mjs`; ~31 tramos no tienen porque en OSM tampoco).
  - `zona`: `"A"`–`"D"` (los de OSM no tienen zona).
  - `fuente`: `"verificada"` (línea continua), `"satelital"` (punteada) u `"osm"` (agregada desde OSM, continua).
  - `osm_id`: solo en tramos que vienen de OSM.
  - `_umap_options`: estilo heredado de uMap; la app lo ignora pero se conserva al exportar.
- Si un `id` de `sin-clasificar.geojson` ya está en asfalto o tierra (porque se pintó y se publicó), la app lo
  ignora en sin clasificar. Así no hace falta tocar `sin-clasificar.geojson` al publicar cambios.
- Los archivos de la zona D del dataset original traen la longitud desplazada −720° (p. ej. `-780.16` en vez
  de `-60.16`). `build-data.mjs` y `app.js` (`normalizarCoords`) la llevan a [−180, 180). Mantener ambas.

## Cómo está armado `app.js`

- `CAPAS = ['asfalto', 'tierra']` son las capas reales (conteos, porcentajes, descargas, destinos de mover).
  `SIN = 'sinclasificar'` es la tercera; `TODAS` las incluye a las tres, con `SIN` al final.
- Un único objeto `estado` (tramos, capas visibles, selección, historial, modo múltiple, nombres, fondo).
  Cada tramo: `{ id, props, geometry, capa, original, largo, layer }`, donde `original` es la capa en los
  datos publicados y `capa` la actual.
- Zoom mínimo según el ancho: `zoomMinimo()` da 15 en compu (escala ~300 m) y 14 en celular (≤ 720 px, escala
  ~500 m); se recalcula al cambiar el tamaño de la ventana. Los nombres se ven desde ese mismo zoom (`zoomEtiquetas()`).
- Zoom entre `zoomMinimo()` (antes `ZOOM_MIN = 15`; se ve toda la ciudad) y `ZOOM_MAX = 18` (escala ~50 m: más cerca, el
  satélite de Esri muestra "Map data not yet available"). `limitarArea()` fija `maxBounds` al área de los datos
  más `LIMITE_M = 5000` m, con `maxBoundsViscosity: 1` (no se puede salir).
- Las calles se dibujan en un renderer **canvas** con `tolerance: 8`. El ancho sale de `anchoCalle()`:
  10 m convertidos a píxeles según el zoom (mín. 3 px, máx. 36 px), para que a zoom alto la calle se vea
  "pintada" y no como una línea encima. Sin clasificar usa el mismo ancho, gris oscuro y punteado, para que se
  distinga bien. El punteado (satelital y sin clasificar) escala con ese ancho.
- Conteos en `resumen()`: por capa junta los nombres distintos (`calles`), cuadras, km y satelitales.
- Los halos de selección van en otro canvas en el pane `halos` (z-index 390), debajo de las calles.
  Los nombres son `L.divIcon` en el pane `etiquetas` (z-index 450). `calcularCorridas()` une las cuadras visibles
  del mismo nombre que están sobre la misma recta (una calle recta entera, aunque mezcle asfalto y tierra), para
  que a zoom 15 —donde una cuadra mide ~24 px— el nombre entre a lo largo de varias cuadras.
  `actualizarEtiquetas()` (en cada `moveend` y en `render()`) pone etiquetas en posiciones fijas a lo largo de
  cada corrida, primero en las calles más largas, y descarta las que se pisan o repiten nombre muy cerca.
- Buscador (`buscar()`): `encontrarCalle()` reconoce el nombre (exacto, "empieza con", "contiene"; sin tildes);
  `ubicarAltura()` busca en `alturas.json` los dos números del mismo lado (par/impar) que encierran la altura,
  a menos de 250 m entre sí (misma cuadra), e interpola; si no hay, usa el más cercano y lo avisa.
  El resaltado y el pin van en la capa `resaltado`, aparte de la selección.
- Movimiento del mapa: `encuadrar()` **vuela** (`flyToBounds`) salvo que reciba `{ animate: false }` o haya
  movimiento reducido; la búsqueda usa `flyTo`. La vista inicial usa `verTodaLaCiudad(false)` (sin vuelo).
  Las pruebas que miden posición esperan a que termine el vuelo.
- **Todo cambio de capa pasa por `asignarCapa()`**. `mover()` además apila en `estado.historial`,
  guarda y vuelve a pintar el panel. "Pintar" es `mover()` desde `SIN`. No mover capas de Leaflet por fuera.
- El panel se redibuja con `render()` (`renderCapas`, `renderSeleccion`, `renderCambios`, `actualizarEtiquetas`).
  Las tarjetas de capa solo muestran el número de calles (`renderCapas` recorre `CAPAS`, no `TODAS`);
  la fecha pública sale de `FECHA_DATOS` (año, mes, día; de ahí `ACTUALIZACION_DATOS` larga y `ACTUALIZACION_CORTA`)
  y debe mantenerse junto con los datos publicados.
  Los botones usan `data-accion` y un único listener delegado en `conectarUI()`.
- `localStorage`:
  - `victoriamap:cambios:v1` → `{ "<id>": "asfalto" | "tierra" }`, solo los tramos que difieren de los datos publicados.
  - `victoriamap:prefs:v1` → `{ visibles, fondo, soloVerificadas }` (los nombres ya no se guardan: siempre se ven).
  - Todo acceso va en `try/catch` (`leerJSON` / `escribirJSON`): la app tiene que andar sin almacenamiento.
- Colores: `PALETAS` en `app.js` y las variables `--c-asfalto`, `--c-tierra`, `--c-sinclasificar` y `--c-sel`
  en CSS (`aplicarFondo` las sincroniza). Si cambiás un color, cambialo en `PALETAS`.

## Convenciones

- Código, identificadores, textos de la interfaz y documentación **en español**. La interfaz usa voseo
  rioplatense ("Hacé clic", "Descargá").
- Números con `Intl.NumberFormat('es-AR')` (`1.112`, `137,1 km`).
- Todo texto que se interpole en `innerHTML` pasa por `esc()` (los nombres de calle vienen de OSM).
- Respetá el estilo del archivo que edites (2 espacios; comillas simples en `public/app.js`, dobles en `scripts/`).
- Nada de librerías nuevas para cosas que se resuelven con el DOM o con Leaflet. Excepción pedida por el dueño:
  **Bootstrap Icons 1.11.3** (CDN jsDelivr con SRI) para los íconos, en las dos páginas (`<i class="bi bi-…">`).
- Colores oscuros: siempre con `:root[data-tema="oscuro"]` / `[data-tema="oscuro"] …`, nunca con
  `@media (prefers-color-scheme: dark)` directo (rompería la elección manual del tema).

## Comandos

```bash
npm run dev            # http://127.0.0.1:5173  ← acá se audita todo antes de publicar
npm run nombres        # recalcula `nombre` en public/data/ (seguro: no pisa cambios)
npm run sin-clasificar # recalcula las cuadras sin clasificar a partir de las capas actuales (seguro)
npm run osm            # vuelve a bajar las calles de OSM (red); después: sin-clasificar y nombres
npm run alturas        # vuelve a bajar la numeración de OSM (red)
npm run data           # regenera TODO public/data/ desde dataset/ — ver advertencia abajo
```

## Cuidado con

- **`npm run data` pisa `public/data/`**. Si los GeoJSON publicados ya incluyen cambios hechos en el mapa
  (descargados y reemplazados), regenerar desde `dataset/` los pierde. Usalo solo si cambió `dataset/`.
  Para refrescar nombres o calles faltantes usá `npm run nombres` / `npm run sin-clasificar`, que son seguros.
- **Los `id` del dataset son secuenciales** según el orden de `dataset/`. Si se agrega o quita un archivo en
  `dataset/` y se regenera, los `id` se corren y los cambios guardados en navegadores apuntarían a otros tramos.
  En ese caso, subir la clave a `victoriamap:cambios:v2` en `app.js` para descartar los cambios viejos.
- Los cambios de cada persona quedan **en su navegador**: dos personas no ven los cambios de la otra.
  Para combinar trabajo, uno exporta, se reemplazan los archivos en `public/data/`, se publica, y recién
  después sigue el otro.
- **Overpass** (la API de OSM) rechaza con HTTP 406 un User-Agent que contenga una URL, y suele estar saturado
  (504): `osm-calles.mjs` usa un User-Agent simple, reintenta y prueba servidores espejo.
- **Fondo "Mapa"**: Esri `Canvas/World_Light_Gray_Base`, gris y **sin textos ni números de casa** (los nombres los
  escribe la app). Esri lo sirve hasta zoom 16; más cerca se agranda. No volver a OpenStreetMap estándar ni a
  `World_Street_Map`: muestran números de casa y líneas de direcciones que se confunden con los datos.
  **CARTO** (`basemaps.cartocdn.com`) ahora pide API key y muestra "API KEY REQUIRED".
- **Fondo "Color"**: Esri `World_Street_Map` con `maxNativeZoom: 17`, porque a zoom 18 trae números de casa dibujados
  (la numeración tiene que depender solo del interruptor).
- **Satélite**: Esri World Imagery, con imagen hasta zoom 18 en Victoria (por eso `ZOOM_MAX`).
- Los nombres y calles de OSM son © colaboradores de OpenStreetMap (ODbL) y el fondo es de Esri: **los créditos no se
  pueden sacar**. Están en una línea al pie del panel (`#creditos-mapa`, `actualizarCreditos()` con la atribución del
  fondo elegido); el control de atribución de Leaflet está desactivado (`attributionControl: false`).
- Las URLs de cada deploy (`victoriamap-xxxx-….vercel.app`) piden login de Vercel. La pública es `victoriamap.vercel.app`.

## Antes de dar un cambio por terminado

1. Probalo a mano en `npm run dev`, en compu y a ancho de celular (≤ 720 px): sin scroll horizontal y con el panel usable.
2. Si cambia el comportamiento, actualizá este archivo y `README.md` (lo que se hizo, no el pedido).
3. Dejalo corriendo en `npm run dev` para que lo audite el dueño. No publiques.
