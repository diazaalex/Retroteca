/**
 * Texturas originales pintadas por código al iniciar (no se descarga ninguna imagen).
 * Casi todas son grises claros: el color real lo pone cada pared con color de vértice.
 */
import * as THREE from 'three';
import { azar, TAU } from '../util.js';

function lienzo(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function textura(c, repetir = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Dibuja algo repetido en los bordes para que la textura empalme sin costuras. */
function empalmado(g, n, x, y, r, f) {
  for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n])
    if (x + dx > -r && x + dx < n + r && y + dy > -r && y + dy < n + r) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); }
}
function grano(g, n, fuerza, r) {
  const d = g.getImageData(0, 0, n, n);
  for (let i = 0; i < d.data.length; i += 4) { const v = (r() - 0.5) * fuerza; d.data[i] += v; d.data[i + 1] += v; d.data[i + 2] += v; }
  g.putImageData(d, 0, 0);
}
function manchas(g, n, cuantas, rMin, rMax, colores, r) {
  for (let i = 0; i < cuantas; i++) {
    const R = r.entre(rMin, rMax), c = r.de(colores), ax = r.entre(0.6, 1.4);
    empalmado(g, n, r() * n, r() * n, R * 1.5, () => {
      g.scale(ax, 1 / ax);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, `rgba(${c})`); q.addColorStop(1, `rgba(${c.replace(/[\d.]+$/, '0')})`);
      g.fillStyle = q; g.fillRect(-R, -R, R * 2, R * 2);
    });
  }
}
function grieta(g, n, r, largo, color, ancho) {
  let x = 0, y = 0, a = r() * TAU; const pts = [[0, 0]];
  for (let i = 0; i < largo; i++) { a += r.entre(-0.7, 0.7); x += Math.cos(a) * n * 0.02; y += Math.sin(a) * n * 0.02; pts.push([x, y]); }
  const R = Math.hypot(x, y) + n * 0.1;
  empalmado(g, n, r() * n, r() * n, R, () => { g.strokeStyle = color; g.lineWidth = ancho; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); });
}

function asfalto() {
  const n = 512, [c, g] = lienzo(n), r = azar(11);
  g.fillStyle = '#6d6a68'; g.fillRect(0, 0, n, n);
  manchas(g, n, 40, 40, 130, ['120,114,108,.35', '70,68,70,.35', '138,128,116,.25'], r);
  // Bacheo: parches más oscuros
  for (let i = 0; i < 3; i++) { const w = r.entre(50, 130), h = r.entre(40, 90); empalmado(g, n, r() * n, r() * n, 150, () => { g.fillStyle = 'rgba(58,56,58,.55)'; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = 'rgba(40,38,40,.6)'; g.lineWidth = 2; g.strokeRect(-w / 2, -h / 2, w, h); }); }
  for (let i = 0; i < 9; i++) grieta(g, n, r, 14, 'rgba(38,36,38,.55)', 1.4);
  for (let i = 0; i < 5200; i++) { const v = r.entre(60, 190) | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 8},.35)`; g.fillRect(r() * n, r() * n, 1.6, 1.6); }
  grano(g, n, 26, r); return textura(c);
}
function banqueta() {
  const n = 512, [c, g] = lienzo(n), r = azar(12), m = n / 2;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = r.entre(196, 214) | 0; g.fillStyle = `rgb(${v},${v - 5},${v - 14})`; g.fillRect(i * m, j * m, m, m); }
  manchas(g, n, 30, 20, 90, ['160,150,136,.3', '226,220,206,.35', '120,112,104,.2'], r);
  g.strokeStyle = 'rgba(112,104,96,.8)'; g.lineWidth = 4; for (const p of [0, m, n]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, n); g.moveTo(0, p); g.lineTo(n, p); g.stroke(); }
  for (let i = 0; i < 4; i++) grieta(g, n, r, 10, 'rgba(110,102,96,.6)', 1.3);
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(80,76,74,.35)'; g.beginPath(); g.arc(r() * n, r() * n, r.entre(1, 3), 0, TAU); g.fill(); }
  grano(g, n, 20, r); return textura(c);
}
function tierra() {
  const n = 512, [c, g] = lienzo(n), r = azar(13);
  g.fillStyle = '#d6d2cc'; g.fillRect(0, 0, n, n);
  manchas(g, n, 60, 20, 110, ['180,172,162,.4', '244,240,232,.4', '150,142,134,.25'], r);
  for (let i = 0; i < 1500; i++) {
    const v = r.entre(120, 235) | 0, R = r.entre(0.8, 3.2);
    empalmado(g, n, r() * n, r() * n, 5, () => { g.fillStyle = `rgba(${v},${v - 6},${v - 14},.65)`; g.beginPath(); g.ellipse(0, 0, R * 1.3, R, r() * 3, 0, TAU); g.fill(); });
  }
  grano(g, n, 34, r); return textura(c);
}
function estuco() {
  const n = 512, [c, g] = lienzo(n), r = azar(14);
  g.fillStyle = '#f1efec'; g.fillRect(0, 0, n, n);
  manchas(g, n, 46, 30, 140, ['255,255,255,.5', '206,200,192,.35', '222,214,206,.4'], r);
  for (let i = 0; i < 900; i++) { const a = r() * 3; empalmado(g, n, r() * n, r() * n, 12, () => { g.rotate(a); g.strokeStyle = r.prob(0.5) ? 'rgba(255,255,255,.28)' : 'rgba(170,164,156,.22)'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 9, 0, 1.4); g.stroke(); }); }
  for (let i = 0; i < 4; i++) grieta(g, n, r, 12, 'rgba(150,140,130,.35)', 1);
  grano(g, n, 14, r); return textura(c);
}
/** Block de concreto sin enjarrar: 4 hiladas por 2 piezas, tres metros por repetición. */
function bloque() {
  const n = 256, [c, g] = lienzo(n), r = azar(15), h = n / 8, w = n / 4;
  g.fillStyle = '#8f8a84'; g.fillRect(0, 0, n, n);
  for (let f = 0; f < 8; f++) for (let k = -1; k < 4; k++) {
    const v = r.entre(186, 222) | 0, x = k * w + (f % 2 ? w / 2 : 0); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
    g.fillRect(x + 1.5, f * h + 1.5, w - 3, h - 3); if (k === -1 && f % 2) g.fillRect(x + n + 1.5, f * h + 1.5, w - 3, h - 3);
  }
  grano(g, n, 30, r); return textura(c);
}
function lamina() {
  const n = 128, [c, g] = lienzo(n);
  for (let x = 0; x < n; x++) { const v = 196 + 52 * Math.sin((x / n) * TAU * 8); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, n); }
  grano(g, n, 12, azar(16)); return textura(c);
}
/** Piso de la plaza: petatillo de barro con cuadros de cantera. */
function adoquin() {
  const n = 512, [c, g] = lienzo(n), r = azar(17), q = n / 16;
  g.fillStyle = '#7c5a48'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    const borde = i === 0 || j === 0 || (i === 8 && j === 8) || (i === 7 && j === 8) || (i === 8 && j === 7) || (i === 7 && j === 7), v = r.entre(-16, 16);
    g.fillStyle = borde ? `rgb(${224 + v},${208 + v},${180 + v})` : `rgb(${188 + v},${122 + v * 0.8},${90 + v * 0.7})`;
    g.fillRect(i * q + 1, j * q + 1, q - 2, q - 2);
  }
  manchas(g, n, 20, 40, 120, ['90,60,46,.18', '255,236,206,.14'], r); grano(g, n, 20, r); return textura(c);
}
function teja() {
  const n = 256, [c, g] = lienzo(n), r = azar(18), w = n / 8, h = n / 4;
  for (let f = 0; f < 4; f++) for (let k = 0; k < 8; k++) {
    const v = r.entre(-22, 22), q = g.createLinearGradient(k * w, 0, (k + 1) * w, 0);
    q.addColorStop(0, `rgb(${116 + v},${54 + v * 0.6},${36 + v * 0.5})`); q.addColorStop(0.5, `rgb(${206 + v},${112 + v * 0.7},${76 + v * 0.6})`); q.addColorStop(1, `rgb(${116 + v},${54 + v * 0.6},${36 + v * 0.5})`);
    g.fillStyle = q; g.fillRect(k * w, f * h, w, h); g.fillStyle = 'rgba(50,20,14,.5)'; g.fillRect(k * w, f * h + h - 5, w, 5);
  }
  return textura(c);
}

/* ---------- Letreros pintados a mano (rótulos) ---------- */

/** [texto, fondo, letra, sombra, adorno] */
const ROTULOS = [
  ['ABARROTES LA ESQUINA', '#f7c325', '#c21f2b', '#5a0f1a', 'rayas'],
  ['TORTILLERÍA EL COMAL', '#fff3da', '#0b7f86', '#f0a32a', 'greca'],
  ['CARNICERÍA LA SIERRA', '#c5202f', '#fff4dc', '#5c0a16', 'linea'],
  ['TALLER EL CHAPARRO', '#174a8c', '#ffd23d', '#0a1f42', 'cuadros'],
  ['PAPELERÍA LUPITA', '#e0447f', '#ffffff', '#6d1240', 'puntos'],
  ['FARMACIA SANTA ROSA', '#ffffff', '#0e8f56', '#b9dccb', 'linea'],
  ['MARISCOS EL ESTERO', '#14a0b8', '#ffffff', '#0a4658', 'olas'],
  ['PANADERÍA LA ESPIGA', '#f4d9a4', '#8a3b12', '#e8a94a', 'greca'],
  ['VULCANIZADORA 24 HRS', '#f2efe6', '#1c1c22', '#d02a2a', 'cuadros'],
  ['DOGOS ESTILO SONORA', '#d8261f', '#ffd83a', '#5a0a0a', 'rayas'],
  ['TACOS DE CARNE ASADA', '#ff8a1f', '#fff8e2', '#7a2608', 'puntos'],
  ['GAS DEL DESIERTO', '#5b2a86', '#ffcf4a', '#2a0f45', 'linea'],
  ['ESTÉTICA Y BARBERÍA', '#1f2f6b', '#ffffff', '#d02a3c', 'rayas'],
  ['MERCADO MUNICIPAL', '#f6ead0', '#7a1f2b', '#d9b46a', 'greca'],
  ['HOTEL PITAHAYA', '#c22a6a', '#ffe9a8', '#5a0c30', 'linea'],
  ['ZAPATERÍA EL TACÓN', '#0d6b57', '#fff1c4', '#053227', 'puntos'],
  ['COYOTAS LA ABUELA', '#ffd667', '#8f2d56', '#fff6d8', 'greca'],
  ['FERRETERÍA EL CLAVO', '#e6501e', '#ffffff', '#5f1a04', 'cuadros'],
  ['NIEVES Y RASPADOS', '#7fd4e8', '#c2185b', '#ffffff', 'olas'],
  ['LAVANDERÍA BURBUJA', '#2f6fd0', '#ffffff', '#123a7a', 'puntos'],
];
/** Segundo juego de letreros: Villa Pitahaya, garajes y edificios públicos. */
const ROTULOS2 = [
  ['AUTOS EL VALLE', '#123a7a', '#ffd83a', '#081c3e', 'linea'], ['GARAJE', '#ffd23d', '#1c1c22', '#c98a12', 'cuadros'],
  ['PLAZA PITAHAYA', '#c2185b', '#ffffff', '#6d0c33', 'linea'], ['PALACIO MUNICIPAL', '#f4e8cf', '#5a3a1e', '#cdae78', 'greca'],
  ['ESTADIO LOS TUNEROS', '#0d6b45', '#ffffff', '#04331f', 'linea'], ['GARITA NOPALERA', '#f2f2ee', '#1f3f6b', '#b9c4d2', 'linea'],
  ['BODEGA DE GRANOS', '#e9c46a', '#5a2f12', '#fff3cf', 'rayas'], ['PAQUETERÍA VELOZ', '#ff6a1f', '#ffffff', '#7a2606', 'cuadros'],
  ['SÚPER LA CANASTA', '#1f8f4a', '#fff6c8', '#0a4020', 'puntos'], ['CINE DORADO', '#1c1430', '#ffcf4a', '#7a1f5a', 'puntos'],
  ['BOUTIQUE ESTILO', '#ffe3ec', '#a1205f', '#ff9fc0', 'linea'], ['CLÍNICA SAN MEZQUITE', '#ffffff', '#1565a8', '#b8d6ee', 'linea'],
];
const FILA = 170, ANCHO_ATLAS = 2048;
export const LETREROS = {};        // clave -> [u0, v0, u1, v1]
export const ATLAS = {};           // clave -> material que tiene ese letrero

function letreros(lista, base, nombresCalles, basePlaca, material, alto, escala) {
  const PLACAS_Y = Math.ceil(lista.length / 2) * FILA + 4, primero = base === 0, [c, g] = lienzo(ANCHO_ATLAS * escala, alto * escala); g.scale(escala, escala);
  const uv = (x, y, w, h) => [(x + 1) / ANCHO_ATLAS, 1 - (y + h - 1) / alto, (x + w - 1) / ANCHO_ATLAS, 1 - (y + 1) / alto], guardar = (k, ...q) => { LETREROS[k] = uv(...q); ATLAS[k] = material; };
  const r = azar(19);
  lista.forEach(([t, fondo, letra, sombra, ad], i) => {
    const x = (i % 2) * 1024, y = (i >> 1) * FILA, w = 1024, h = FILA;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y);
    g.fillStyle = fondo; g.fillRect(0, 0, w, h); g.fillStyle = sombra;
    if (ad === 'rayas') for (let k = -4; k < 60; k++) { g.beginPath(); g.moveTo(k * 40, h); g.lineTo(k * 40 + 20, h); g.lineTo(k * 40 + 38, h - 20); g.lineTo(k * 40 + 18, h - 20); g.fill(); g.beginPath(); g.moveTo(k * 40, 20); g.lineTo(k * 40 + 20, 20); g.lineTo(k * 40 + 38, 0); g.lineTo(k * 40 + 18, 0); g.fill(); }
    if (ad === 'linea') { g.fillRect(0, 12, w, 7); g.fillRect(0, h - 19, w, 7); }
    if (ad === 'cuadros') for (let k = 0; k < 64; k++) for (const q of [0, 1]) { if ((k + q) % 2) { g.fillRect(k * 16, q * 10, 16, 10); g.fillRect(k * 16, h - 20 + q * 10, 16, 10); } }
    if (ad === 'puntos') for (let k = 0; k < 40; k++) for (const q of [13, h - 13]) { g.beginPath(); g.arc(k * 26 + 13, q, 6, 0, TAU); g.fill(); }
    if (ad === 'greca') for (let k = 0; k < 32; k++) for (const q of [6, h - 24]) { g.fillRect(k * 32, q, 24, 5); g.fillRect(k * 32 + 19, q, 5, 18); g.fillRect(k * 32 + 8, q + 13, 16, 5); g.fillRect(k * 32 + 8, q + 9, 5, 5); }
    if (ad === 'olas') { g.lineWidth = 6; g.strokeStyle = sombra; for (const q of [14, h - 14]) { g.beginPath(); for (let k = 0; k <= w; k += 8) g.lineTo(k, q + Math.sin(k / 16) * 6); g.stroke(); } }
    let tam = 92; g.textAlign = 'center'; g.textBaseline = 'middle';
    do { g.font = `${tam}px Bungee, Impact, sans-serif`; tam -= 3; } while (g.measureText(t).width > 940);
    g.lineJoin = 'round'; g.fillStyle = sombra; for (let k = 7; k > 0; k--) g.fillText(t, 512 + k, h / 2 + 4 + k);
    g.fillStyle = letra; g.fillText(t, 512, h / 2 + 4);
    g.restore(); guardar(base + i, x, y, w, h);
  });
  // Placas con el nombre de cada calle
  nombresCalles.forEach((t, i) => {
    const x = (i % 5) * 340, y = PLACAS_Y + ((i / 5) | 0) * 86;
    g.fillStyle = '#0d5a3c'; g.fillRect(x, y, 338, 84); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(x + 7, y + 7, 324, 70);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let tam = 48;
    do { g.font = `700 ${tam}px "Barlow Condensed", Arial Narrow, sans-serif`; tam -= 2; } while (g.measureText(t).width > 300);
    g.fillText(t, x + 169, y + 44); guardar('calle' + (basePlaca + i), x, y, 338, 84);
  });
  // Bardas pintadas con anuncios de baile
  const barda = (k, x, w, fn) => { g.save(); g.beginPath(); g.rect(x, 1878, w, 170); g.clip(); g.translate(x, 1878); fn(w); g.restore(); guardar(k, x, 1878, w, 170); };
  if (primero) {
  barda('baile', 0, 1024, (w) => {
    const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#ffe23a'); q.addColorStop(0.5, '#ff5fa8'); q.addColorStop(1, '#31c6e8'); g.fillStyle = q; g.fillRect(0, 0, w, 170);
    g.fillStyle = '#15101c'; g.textAlign = 'center'; g.font = '74px Bungee, Impact'; g.fillText('GRAN BAILE', w / 2, 84); g.font = '700 48px "Barlow Condensed", Arial'; g.fillText('SÁBADO 8 PM · PLAZA NOPALERA · NORTEÑO Y BANDA', w / 2, 140);
  });
  barda('barda2', 1024, 1024, (w) => {
    g.fillStyle = '#f7f1e2'; g.fillRect(0, 0, w, 170); g.fillStyle = '#c21f2b'; g.textAlign = 'center'; g.font = '66px Bungee, Impact'; g.fillText('SE RENTA LOCAL', w / 2, 80);
    g.fillStyle = '#174a8c'; g.font = '700 52px "Barlow Condensed", Arial'; g.fillText('INFORMES AQUÍ CON DON BETO', w / 2, 140);
  });
  // Señal de alto
  g.save(); g.translate(1790, PLACAS_Y + 85); g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(Math.cos((k + 0.5) * TAU / 8) * 84, Math.sin((k + 0.5) * TAU / 8) * 84); g.closePath(); g.fillStyle = '#c3151f'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff'; g.font = '700 62px "Barlow Condensed", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALTO', 0, 4); g.restore(); guardar('alto', 1705, PLACAS_Y, 170, 170);
  }
  g.fillStyle = '#fff'; g.fillRect(1900, PLACAS_Y, 100, 100); guardar(primero ? 'blanco' : 'blanco2', 1920, PLACAS_Y + 20, 40, 40);
  r(); return textura(c, false);
}

/** Nubes en gris, empalmables, para la bóveda del cielo. */
function nubes() {
  const n = 256, [c, g] = lienzo(n), d = g.createImageData(n, n), r = azar(20), capas = [];
  for (let o = 0; o < 5; o++) { const q = 4 << o, m = new Float32Array(q * q); for (let i = 0; i < m.length; i++) m[i] = r(); capas.push([q, m]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0, a = 0.5;
    for (const [q, m] of capas) {
      const fx = (x / n) * q, fy = (y / n) * q, i = fx | 0, j = fy | 0, s = (t) => t * t * (3 - 2 * t), tx = s(fx - i), ty = s(fy - j), p = (e, f) => m[(f % q) * q + (e % q)];
      v += a * ((p(i, j) * (1 - tx) + p(i + 1, j) * tx) * (1 - ty) + (p(i, j + 1) * (1 - tx) + p(i + 1, j + 1) * tx) * ty); a *= 0.5;
    }
    const k = (y * n + x) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v * 262; d.data[k + 3] = 255;
  }
  g.putImageData(d, 0, 0); const t = textura(c); t.colorSpace = THREE.NoColorSpace; return t;
}

export function crearTexturas(callesA, callesB, esc) {
  return { asfalto: asfalto(), banqueta: banqueta(), tierra: tierra(), estuco: estuco(), bloque: bloque(), lamina: lamina(), adoquin: adoquin(), teja: teja(), letreros: letreros(ROTULOS, 0, callesA, 0, 'letreros', 2048, esc), letreros2: letreros(ROTULOS2, 20, callesB, 10, 'letreros2', 1290, esc), nubes: nubes() };
}
