'use strict';

/* Landing: calcula las cifras con los mismos GeoJSON que usa el mapa y dibuja las calles reales de fondo, detrás del botón.
   Los archivos quedan en la caché del navegador, así que "Ver el mapa" abre más rápido. */

const ARCHIVOS = { asfalto: 'data/asfalto.geojson', tierra: 'data/tierra.geojson' };
const fmtEntero = new Intl.NumberFormat('es-AR');
const fmtDecimal = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Igual que en app.js: lleva longitudes "con vueltas" (exportaciones de uMap) a [-180, 180).
const normalizarLon = (lon) => (lon >= -180 && lon < 180 ? lon : ((((lon + 180) % 360) + 360) % 360) - 180);
const lineasDe = (g) => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [])
  .map((l) => l.map(([lon, lat]) => [normalizarLon(lon), lat]));

function distancia([lon1, lat1], [lon2, lat2]) {
  const rad = Math.PI / 180;
  const h = Math.sin(((lat2 - lat1) * rad) / 2) ** 2
    + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.sqrt(h));
}

const movimientoReducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Cuenta de 0 al valor en ~1,2 s (con frenado al final). Sin animación si el dispositivo pide menos movimiento. */
function contar(elemento, valor, formato, duracion = 1200) {
  if (movimientoReducido()) {
    elemento.textContent = formato(valor);
    return Promise.resolve();
  }
  return new Promise((listo) => {
    const inicio = performance.now();
    const paso = (ahora) => {
      const k = Math.min(1, (ahora - inicio) / duracion);
      elemento.textContent = formato(valor * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(paso);
      else {
        elemento.textContent = formato(valor);
        listo();
      }
    };
    requestAnimationFrame(paso);
  });
}

async function mostrarCifras(capas) {
  const calles = new Set();
  const largo = { asfalto: 0, tierra: 0 };
  for (const [capa, features] of Object.entries(capas)) {
    for (const f of features) {
      if (f.properties?.nombre) calles.add(f.properties.nombre);
      for (const l of lineasDe(f.geometry)) for (let i = 1; i < l.length; i++) largo[capa] += distancia(l[i - 1], l[i]);
    }
  }
  const total = largo.asfalto + largo.tierra;
  const porcentaje = (v) => `${fmtDecimal.format(v)} %`;
  await Promise.all([
    contar(document.getElementById('cifra-calles'), calles.size, (v) => fmtEntero.format(Math.round(v))),
    // La superficie (12–15 km², ciudad de Victoria con los alrededores sobre las rutas) es una estimación fija
    // del dueño, escrita en index.html: los datos no la dan (las cuadras relevadas cubren unos 6,9 km²).
    contar(document.getElementById('cifra-asfalto'), (largo.asfalto / total) * 100, porcentaje),
    contar(document.getElementById('cifra-tierra'), (largo.tierra / total) * 100, porcentaje),
  ]);
}

/** Grados decimales a "32°37′ S" (sexagesimal, como en un plano impreso). */
function gradosMinutos(valor, positivo, negativo) {
  const abs = Math.abs(valor);
  let grados = Math.floor(abs);
  let minutos = Math.round((abs - grados) * 60);
  if (minutos === 60) { grados += 1; minutos = 0; }
  return `${grados}°${String(minutos).padStart(2, '0')}′ ${valor < 0 ? negativo : positivo}`;
}

/** Barra de escala de la lámina: el largo redondo más grande que entre en ~120 px. */
function ponerEscala(pxPorMetro) {
  const largos = [50, 100, 200, 250, 500, 1000, 2000, 5000];
  const metros = largos.filter((m) => m * pxPorMetro <= 120).pop() ?? largos[0];
  document.getElementById('escala-barra').style.width = `${Math.round(metros * pxPorMetro)}px`;
  document.getElementById('escala-texto').textContent = metros >= 1000 ? `${fmtEntero.format(metros / 1000)} km` : `${metros} m`;
  document.getElementById('escala').hidden = false;
}

/**
 * Dibuja todas las cuadras en el canvas de fondo, centradas y ajustadas al hero, y actualiza la escala y
 * las coordenadas del centro. Con `animar`, las calles aparecen de a poco desde el centro hacia afuera (~1,6 s).
 */
let animacionDibujo = 0;
let plano = null; // lo último que se dibujó: lo usa el zoom al tocar "Ver el mapa"

function dibujar(capas, animar = false) {
  cancelAnimationFrame(animacionDibujo); // si se redibuja (cambio de tamaño o de tema), corta la animación anterior
  const canvas = document.getElementById('trazado');
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // Proyección simple (suficiente para una ciudad): x = lon·cos(lat), y = -lat.
  const todas = Object.values(capas).flat().flatMap((f) => lineasDe(f.geometry));
  const k = Math.cos((todas[0][0][1] * Math.PI) / 180);
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const l of todas) for (const [lon, lat] of l) {
    minX = Math.min(minX, lon * k); maxX = Math.max(maxX, lon * k);
    minY = Math.min(minY, -lat); maxY = Math.max(maxY, -lat);
  }
  // En celular el plano se agranda y se recorta un poco: llena la pantalla detrás del texto.
  const angosto = width <= 860;
  const margen = angosto ? 0.04 : 0.07;
  const escala = Math.min((width * (1 - 2 * margen)) / (maxX - minX), (height * (1 - 2 * margen)) / (maxY - minY))
    * (angosto ? 1.6 : 1);
  const ox = (width - (maxX - minX) * escala) / 2;
  const oy = (height - (maxY - minY) * escala) / 2;
  ponerEscala(escala / 111320); // en esta proyección, 1 unidad ≈ 1° de latitud ≈ 111,32 km
  document.getElementById('coordenadas').textContent =
    `${gradosMinutos(-(minY + maxY) / 2, 'N', 'S')} · ${gradosMinutos((minX + maxX) / 2 / k, 'E', 'O')}`;

  const estilos = getComputedStyle(document.documentElement);
  const color = { asfalto: estilos.getPropertyValue('--c-asfalto').trim(), tierra: estilos.getPropertyValue('--c-tierra').trim() };
  const trazos = [];
  for (const capa of ['tierra', 'asfalto']) {
    for (const f of capas[capa]) {
      for (const l of lineasDe(f.geometry)) {
        const pts = l.map(([lon, lat]) => [ox + (lon * k - minX) * escala, oy + (-lat - minY) * escala]);
        const [mx, my] = pts[Math.floor(pts.length / 2)];
        trazos.push({ capa, pts, d: Math.hypot(mx - width / 2, my - height / 2) });
      }
    }
  }
  ctx.lineCap = 'round';
  const ancho = angosto ? { asfalto: 2, tierra: 1.5 } : { asfalto: 2.4, tierra: 1.8 }; // asfalto más grueso, como en un plano
  const pintar = (desde, hasta) => {
    for (let i = desde; i < hasta; i++) {
      const { capa, pts } = trazos[i];
      ctx.strokeStyle = color[capa];
      ctx.lineWidth = ancho[capa];
      ctx.beginPath();
      pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  };

  // centro: el medio de la ciudad en el dibujo (hacia ahí va el zoom de "Ver el mapa")
  const centro = [ox + ((maxX - minX) * escala) / 2, oy + ((maxY - minY) * escala) / 2];
  plano = { canvas, ctx, dpr, trazos, color, ancho, centro };
  canvas.classList.add('listo');
  if (!animar || movimientoReducido()) {
    pintar(0, trazos.length);
    return;
  }
  trazos.sort((a, b) => a.d - b.d);
  const inicio = performance.now();
  let hechos = 0;
  const paso = (ahora) => {
    // El reloj del primer cuadro puede ser un poco anterior a `inicio`: se limita a [0, 1].
    const t = Math.min(1, Math.max(0, (ahora - inicio) / 1600));
    const meta = Math.max(hechos, Math.min(trazos.length, Math.round(trazos.length * (1 - (1 - t) ** 2))));
    pintar(hechos, meta);
    hechos = meta;
    if (t < 1) animacionDibujo = requestAnimationFrame(paso);
  };
  animacionDibujo = requestAnimationFrame(paso);
}

/* ---------- Zoom al mapa ----------
   Al tocar "Ver el mapa", la cámara se hunde en el plano de fondo hacia el centro de Victoria, como al hacer zoom en
   un mapa, y recién ahí se abre el mapa, que arranca con el efecto opuesto (se aleja desde el zoom más cercano; ver
   `entrarDesdePortada()` en app.js). El plano se redibuja en cada cuadro (no se estira una imagen), así las calles
   se ven nítidas y se ensanchan con el aumento, como en el mapa. */
const ZOOM_MS = 400; // el dueño lo pidió más corto (era 0,8 s)
const CLAVE_ENTRADA = 'victoriamap:entrada-zoom'; // avisa al mapa que llegamos con el zoom (sessionStorage)
const ZOOM_FINAL = 9; // aumento al terminar (×9)
let yendoAlMapa = false;

/**
 * Dibuja el plano aumentado `s` veces alrededor del punto (x, y) (coordenadas del dibujo original). Durante el zoom
 * el canvas ocupa toda la ventana: (dx, dy) es dónde estaba la esquina del canvas original, para que no salte.
 */
function pintarZoom(x, y, s, dx, dy) {
  const { canvas, ctx, dpr, trazos, color, ancho } = plano;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (dx + x * (1 - s)), dpr * (dy + y * (1 - s)));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const capa of ['tierra', 'asfalto']) {
    // Un solo trazo por capa: con ~1.400 cuadras por cuadro, así va fluido también en celular.
    ctx.beginPath();
    for (const t of trazos) {
      if (t.capa !== capa) continue;
      t.pts.forEach(([px, py], j) => (j ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    }
    ctx.strokeStyle = color[capa];
    ctx.lineWidth = (ancho[capa] * Math.sqrt(s)) / s; // en pantalla el ancho crece como la raíz del aumento
    ctx.stroke();
  }
}

function irAlMapa(evento) {
  // Ctrl/Cmd/Shift/clic del medio (abrir en otra pestaña), sin datos o con "reducir movimiento": enlace normal.
  if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey
    || evento.altKey || !plano || movimientoReducido()) return;
  evento.preventDefault();
  if (yendoAlMapa) return;
  yendoAlMapa = true;
  cancelAnimationFrame(animacionDibujo);
  const destino = evento.currentTarget.href;
  const lienzo = plano.canvas.getBoundingClientRect();
  const [x, y] = plano.centro; // el centro de Victoria en el dibujo
  const [bx, by] = [lienzo.left + x, lienzo.top + y]; // el mismo punto en la ventana
  try { sessionStorage.setItem(CLAVE_ENTRADA, String(Date.now())); } catch { /* sin almacenamiento: el mapa abre normal */ }

  // CSS: el plano pasa a verse a pleno (sin máscara) y a cubrir toda la ventana, no solo la primera parte.
  document.documentElement.classList.add('zoom-al-mapa');
  plano.canvas.width = Math.round(innerWidth * plano.dpr);
  plano.canvas.height = Math.round(innerHeight * plano.dpr);
  // Los textos se agrandan y se desvanecen alrededor del centro, como si la cámara pasara a través de ellos.
  // (Animaciones por JS: las de entrada de CSS quedan fijas con `both` y taparían una transición.)
  const texto = document.querySelector('.hero-texto');
  const caja = texto.getBoundingClientRect();
  texto.style.transformOrigin = `${bx - caja.left}px ${by - caja.top}px`;
  texto.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.7)' }],
    { duration: ZOOM_MS * 0.45, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  document.querySelectorAll('.hero-coords, .hero-pie, .bloques, .tema-menu')
    .forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ZOOM_MS * 0.5, fill: 'forwards' }));
  // Al final, un velo del color de fondo: el paso al mapa no corta de golpe.
  const velo = document.createElement('div');
  velo.className = 'velo-zoom';
  document.body.append(velo);
  velo.animate([{ opacity: 0 }, { opacity: 1 }],
    { duration: ZOOM_MS * 0.4, delay: ZOOM_MS * 0.6, easing: 'ease-in', fill: 'forwards' });

  const irse = () => { if (yendoAlMapa) location.href = destino; };
  setTimeout(irse, ZOOM_MS + 300); // por si la pestaña deja de dibujar cuadros
  const inicio = performance.now();
  const paso = (ahora) => {
    const t = Math.min(1, Math.max(0, (ahora - inicio) / ZOOM_MS));
    // Aumento exponencial y acelerado: se siente como "zambullirse" en el mapa.
    pintarZoom(x, y, ZOOM_FINAL ** (t * t), lienzo.left, lienzo.top);
    if (t < 1) animacionDibujo = requestAnimationFrame(paso);
    else irse();
  };
  animacionDibujo = requestAnimationFrame(paso);
}

document.querySelector('.cta').addEventListener('click', irAlMapa);

async function iniciar() {
  try {
    const [asfalto, tierra] = await Promise.all(Object.values(ARCHIVOS).map(async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
      return (await r.json()).features ?? [];
    }));
    const capas = { asfalto, tierra };
    mostrarCifras(capas);
    dibujar(capas, true);
    let espera;
    window.addEventListener('resize', () => {
      clearTimeout(espera);
      espera = setTimeout(() => dibujar(capas), 150);
    });
    window.addEventListener('cambio-tema', () => dibujar(capas)); // los colores salen de las variables CSS
    // Al volver con "Atrás", el navegador puede mostrar la página tal como quedó (zoom hecho): se restablece.
    window.addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      yendoAlMapa = false;
      document.documentElement.classList.remove('zoom-al-mapa');
      document.querySelectorAll('.velo-zoom').forEach((v) => v.remove());
      document.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      dibujar(capas);
    });
  } catch (error) {
    console.error(error); // las cifras quedan con "—"; el botón al mapa sigue funcionando
  }
}

iniciar();
