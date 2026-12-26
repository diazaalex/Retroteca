/**
 * Casas, comercios y portales. Cada edificio se arma en su marco local:
 * el frente está en z = 0 mirando a +Z, el cuerpo va hacia -Z y x corre a lo ancho.
 *
 * Obra lleva dos capas: "base" (muros, siempre visible) y "detalle"
 * (rejas, marcos, puertas...), que se oculta de lejos para ahorrar triángulos.
 */
import * as THREE from 'three';
import { Constructor, tono } from './constructor.js';
import { ATLAS, LETREROS } from './texturas.js';
import { suelo, terreno } from './trazo.js';
import { azar } from '../util.js';

export const PINTURAS = [
  [0xf6c445, 0xb5452c], [0xe35f8d, 0x7c2450], [0x3aa9a4, 0x15595e], [0xf2dfb8, 0x9c4b32], [0xd9683c, 0x7a2f1f],
  [0x5b8fd0, 0x24457c], [0xf7efe2, 0x2f6d8f], [0xa9c46a, 0x4c6b2c], [0xf0aa84, 0x8c3f3a], [0xb294c9, 0x573a72],
  [0xf3e9d2, 0xc0392b], [0xe9a13b, 0x6b3a1e], [0x8fcad0, 0xd0573c], [0xefe4d0, 0x6a7d3a], [0xcf4b4b, 0xf0d9a8],
];
const HERRERIA = [0x2a2a30, 0xf5f1e6, 0x5a2a1e, 0x1f4a3a, 0x22335c];

export class Obra {
  constructor(col, inst, marcas) { this.b = new Constructor(col); this.d = new Constructor(col); this.inst = inst; this.marcas = marcas; this.pila = []; this.f = [0, 0, 0, 0]; }
  marco(x, y, z, g) { this.f = [x, y, z, g]; this.b.marco(x, y, z, g); this.d.marco(x, y, z, g); return this; }
  /** Dibuja dentro de un marco hijo (una pared lateral, un balcón...). */
  en(x, y, z, g, fn) { const f = this.f, p = this.b.mundo(x, y, z); this.marco(p[0], p[1], p[2], f[3] + g); fn(); this.marco(...f); }
  /** Coloca un objeto instanciado en coordenadas locales. */
  pon(tipo, x, y, z, ry = 0, s = 1, tinte = null) { const p = this.b.mundo(x, y, z); this.inst.poner(tipo, p[0], p[1], p[2], ry + this.b.giro * Math.PI / 2, s, tinte); }
  /** Marca la huella para el minimapa. */
  huella(x0, z0, x1, z1, tipo) { const a = this.b.mundo(x0, 0, z0), b = this.b.mundo(x1, 0, z1); this.marcas.push([Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.abs(a[0] - b[0]), Math.abs(a[2] - b[2]), tipo]); }
}

/* ---------- Piezas ---------- */

export function ventana(o, x, y, w, h, z, { marco = 0xf4efe4, reja = null, toldo = null } = {}) {
  const { b, d } = o, g = 0.09;
  const s = Math.abs(Math.sin(x * 12.9 + y * 5.1 + o.f[0] * 7.13 + o.f[1] * 3.7 + o.f[2] * 3.31) * 4375.85) % 1;
  b.quad('vidrio', [x - w / 2, y, z + 0.02], [x + w / 2, y, z + 0.02], [x + w / 2, y + h, z + 0.02], [x - w / 2, y + h, z + 0.02], 0x2c3d4a, [s, 0, s, 0]);
  for (const [a, c, e, f] of [[-w / 2 - g, -g, w / 2 + g, 0], [-w / 2 - g, h, w / 2 + g, h + g], [-w / 2 - g, 0, -w / 2, h], [w / 2, 0, w / 2 + g, h]])
    d.caja('liso', x + a, y + c, z, x + e, y + f, z + 0.08, marco, { sin: 'n' });
  d.caja('liso', x - 0.025, y, z, x + 0.025, y + h, z + 0.05, marco, { sin: 'ntb' });
  d.caja('liso', x - w / 2 - 0.16, y - 0.17, z, x + w / 2 + 0.16, y - 0.08, z + 0.17, tono(marco, 0.92), { sin: 'n' });
  if (reja !== null) {
    const n = Math.max(3, Math.round(w / 0.19));
    for (let i = 0; i <= n; i++) { const u = x - w / 2 + (w * i) / n; d.caja('liso', u - 0.012, y - 0.05, z + 0.13, u + 0.012, y + h + 0.05, z + 0.155, reja, { sin: 'ntb' }); }
    for (const v of [0.02, h * 0.5, h - 0.02]) d.caja('liso', x - w / 2 - 0.05, y + v - 0.015, z + 0.12, x + w / 2 + 0.05, y + v + 0.015, z + 0.165, reja, { sin: 'nb' });
  }
  if (toldo !== null) lona(o, x, y + h + 0.32, w + 0.5, 0.75, 0.42, z, toldo);
}

/** Toldo de lona a rayas. */
export function lona(o, x, y, w, vuelo, caida, z, col, col2 = 0xfaf4e6) {
  const n = Math.max(4, Math.round(w / 0.4)), s = w / n;
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + i * s, e = a + s, k = i % 2 ? col2 : col;
    o.b.quad('lisoDoble', [a, y - caida, z + vuelo], [e, y - caida, z + vuelo], [e, y, z], [a, y, z], k);
    o.d.quad('lisoDoble', [a, y - caida - 0.2, z + vuelo], [e, y - caida - 0.2, z + vuelo], [e, y - caida, z + vuelo], [a, y - caida, z + vuelo], tono(k, 0.9));
  }
}

export function puerta(o, x, y, w, h, z, col, reja = false) {
  const { d, b } = o;
  b.quad('liso', [x - w / 2, y, z + 0.03], [x + w / 2, y, z + 0.03], [x + w / 2, y + h, z + 0.03], [x - w / 2, y + h, z + 0.03], col);
  const m = tono(col, 0.6), c = tono(col, 1.18), t = w / 2 - 0.12;
  for (const s of [-1, 1]) d.caja('liso', x + s * (w / 2) - 0.05, y, z, x + s * (w / 2) + 0.05, y + h + 0.05, z + 0.1, m, { sin: 'nb' });
  d.caja('liso', x - w / 2, y + h, z, x + w / 2, y + h + 0.08, z + 0.1, m, { sin: 'nb' });
  for (const [v0, v1] of [[0.12, 0.42], [0.47, 0.72], [0.77, 0.95]]) d.caja('liso', x - t, y + h * v0, z + 0.03, x + t, y + h * v1, z + 0.055, c, { sin: 'n' });
  d.caja('liso', x + t - 0.1, y + h * 0.45, z + 0.05, x + t - 0.02, y + h * 0.5, z + 0.11, 0xe8c25a, { sin: 'n' });
  if (reja) for (let i = 0; i <= 6; i++) { const u = x - w / 2 + (w * i) / 6; d.caja('liso', u - 0.012, y, z + 0.12, u + 0.012, y + h, z + 0.14, 0x26262b, { sin: 'ntb' }); }
}

/** Cortina metálica de local. abierto = 0..1 */
function cortina(o, x, y, w, h, z, col, abierto) {
  const { b, d } = o, yc = y + h * abierto;
  if (abierto > 0.05) b.quad('vidrio', [x - w / 2, y, z + 0.02], [x + w / 2, y, z + 0.02], [x + w / 2, yc, z + 0.02], [x - w / 2, yc, z + 0.02], 0x33302e, [0.85, 0, 0.85, 0]);
  b.quad('lamina', [x + w / 2, yc, z + 0.04], [x + w / 2, y + h, z + 0.04], [x - w / 2, y + h, z + 0.04], [x - w / 2, yc, z + 0.04], col, [0, 0, (h - (yc - y)) / 1.1, w / 1.1]);
  for (const s of [-1, 1]) d.caja('liso', x + s * w / 2 - 0.06, y, z, x + s * w / 2 + 0.06, y + h, z + 0.12, tono(col, 0.6), { sin: 'nb' });
  d.caja('liso', x - w / 2 - 0.06, y + h - 0.02, z, x + w / 2 + 0.06, y + h + 0.24, z + 0.24, tono(col, 0.75), { sin: 'n' });
  d.caja('liso', x - w / 2, yc - 0.08, z, x + w / 2, yc, z + 0.09, tono(col, 0.5), { sin: 'n' });
}

export function letrero(o, k, x, y, w, z, alto = w / 6) {
  o.d.caja('liso', x - w / 2 - 0.06, y - 0.06, z, x + w / 2 + 0.06, y + alto + 0.06, z + 0.09, 0x3a3230, { sin: 'n' });
  o.b.quad(ATLAS[k], [x - w / 2, y, z + 0.1], [x + w / 2, y, z + 0.1], [x + w / 2, y + alto, z + 0.1], [x - w / 2, y + alto, z + 0.1], 0xffffff, LETREROS[k]);
}

export function barandal(o, x0, x1, y, z, col, alto = 0.95) {
  const { d } = o, n = Math.max(2, Math.round((x1 - x0) / 0.16));
  d.caja('liso', x0, y + alto - 0.05, z - 0.03, x1, y + alto, z + 0.03, col, { sin: '' });
  d.caja('liso', x0, y + 0.08, z - 0.015, x1, y + 0.11, z + 0.015, col);
  for (let i = 0; i <= n; i++) { const u = x0 + ((x1 - x0) * i) / n; d.caja('liso', u - 0.011, y, z - 0.011, u + 0.011, y + alto, z + 0.011, col, { sin: 'tb' }); }
}

/** Muro con arco de medio punto: rellena desde la curva hasta yTop. */
export function arco(c, k, xc, w, yImp, yTop, z0, z1, col, { seg = 10, peralte = 1, esc = 4 } = {}) {
  const r = w / 2, p = Array.from({ length: seg + 1 }, (_, i) => { const a = Math.PI - (i / seg) * Math.PI; return [xc + Math.cos(a) * r, yImp + Math.sin(a) * r * peralte]; });
  for (let i = 0; i < seg; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1], uv = (x, y) => [x / esc, y / esc];
    c.quad(k, [ax, ay, z1], [bx, by, z1], [bx, yTop, z1], [ax, yTop, z1], col, [...uv(ax, ay), ...uv(bx, yTop)]);
    c.quad(k, [bx, by, z0], [ax, ay, z0], [ax, yTop, z0], [bx, yTop, z0], col, [...uv(-bx, by), ...uv(-ax, yTop)]);
    c.quad(k, [ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1], tono(col, 0.82), [0, 0, 0.2, 0.2]);
  }
}

/** Jardín al frente: barda baja con reja, entrada de cochera y plantas. */
export function jardinFrontal(o, w, f, r, puertaX) {
  const { b, d } = o, c = r.de([0xf3ead8, 0xd9b48a, 0xe6cdb0, 0xc98f6a]), h = r.de(HERRERIA), px = puertaX * (w / 2 - 1.05), cochera = -puertaX * (w / 2 - 2), x0 = -w / 2, x1 = w / 2;
  const libre = [[px - 0.7, px + 0.7], [cochera - 1.6, cochera + 1.6]].sort((a, e) => a[0] - e[0]); let x = x0; for (const [a, e] of [...libre, [x1, x1]]) { if (a - x > 0.3) { b.solido('estuco', x, -0.3, f - 0.18, a, 0.7, f, c, { sin: 'b', fino: true, pie: 0.85 }); barandal(o, x + 0.05, a - 0.05, 0.7, f - 0.09, h, 0.7); } x = Math.max(x, e); }
  b.quad('banqueta', [cochera - 1.6, 0.012, f], [cochera + 1.6, 0.012, f], [cochera + 1.6, 0.012, 0], [cochera - 1.6, 0.012, 0], 0xe6dfd2, [0, 0, 1.2, f / 2.6]); b.quad('banqueta', [px - 0.6, 0.012, f], [px + 0.6, 0.012, f], [px + 0.6, 0.012, 0], [px - 0.6, 0.012, 0], 0xe6dfd2, [0, 0, 0.5, f / 2.6]);
  const mx = (px + cochera) / 2; if (r.prob(0.7)) { o.pon(r.de(['naranjo', 'buganvilia', 'palma']), mx, -0.05, f * 0.5, r() * 6, r.entre(0.7, 0.95)); b.choqueCilindro(mx, f * 0.5, 0.15, 0, 2); } o.pon('maceta', px + puertaX * -0.9, 0, 0.5);
}

/** Azotea con pretil, y las cosas que siempre hay arriba. */
function azotea(o, x0, z0, x1, z1, y, muro, orilla, r, { alto = 0.55, cosas = true } = {}) {
  const { b, d } = o, g = 0.16, piso = r.de([0xb5543f, 0xb5543f, 0xd9d3c8, 0xc9beb0, 0xe9e6df]);
  b.quad('estuco', [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], piso, [x0 / 4, -z1 / 4, x1 / 4, -z0 / 4]);
  for (const [a, c, e, f] of [[x0, z1 - g, x1, z1], [x0, z0, x1, z0 + g], [x0, z0 + g, x0 + g, z1 - g], [x1 - g, z0 + g, x1, z1 - g]]) { b.caja('estuco', a, y, c, e, y + alto, f, muro); b.choque(a, y, c, e, y + alto, f, true); }
  d.caja('liso', x0 - 0.06, y + alto, z1 - g - 0.04, x1 + 0.06, y + alto + 0.09, z1 + 0.07, orilla, { sin: '' });
  if (!cosas) return;
  const w = x1 - x0, h = z1 - z0; if (w < 4 || h < 4) return;
  // Tinaco sobre su base de block
  const tx = r.prob(0.5) ? x0 + 1.3 : x1 - 1.3, tz = z0 + r.entre(1.2, h * 0.5);
  b.solido('bloque', tx - 0.75, y, tz - 0.75, tx + 0.75, y + 0.8, tz + 0.75, 0xd8d0c4, { esc: 1.6, fino: true });
  o.pon('tinaco', tx, y + 0.8, tz, 0, 1, r.prob(0.6) ? 0x2b2826 : 0xd9b98a); b.choqueCilindro(tx, tz, 0.55, y + 0.8, y + 2.3);
  const lx = tx > (x0 + x1) / 2 ? x0 + 1.2 : x1 - 1.2;
  if (r.prob(0.65)) o.pon('gas', lx, y, z0 + r.entre(1.2, h - 1.5), r.prob(0.5) ? 0 : Math.PI / 2);
  if (r.prob(0.75)) { const cz = z0 + r.entre(1.5, h - 1.5); o.pon('cooler', (x0 + x1) / 2 + r.entre(-1, 1), y, cz); }
  if (r.prob(0.5)) o.pon('antena', lx, y, z1 - 0.8, r.entre(-0.5, 0.8));
  if (r.prob(0.35) && w > 6) { // Tendedero
    const tz2 = z0 + h * 0.62; for (const u of [x0 + 1, x1 - 1]) d.caja('liso', u - 0.03, y, tz2 - 0.03, u + 0.03, y + 1.7, tz2 + 0.03, 0x8a8f94);
    let u = x0 + 1.3; while (u < x1 - 1.7) { const a = r.entre(0.4, 0.75), c = r.de([0xffffff, 0xd84a5e, 0x3f78c0, 0xf0c040, 0x57a06a, 0xf3a6c0]); d.quad('papel', [u, y + 1.62, tz2], [u + a, y + 1.62, tz2], [u + a, y + 1.62 - r.entre(0.5, 0.85), tz2], [u, y + 1.62 - 0.7, tz2], c, [0, 0, 1, 1]); u += a + r.entre(0.08, 0.3); }
  }
}

function varillas(o, x0, x1, z0, z1, y) {
  for (const x of [x0 + 0.15, x1 - 0.15]) for (const z of [z0 + 0.15, z1 - 0.15]) {
    o.b.caja('bloque', x - 0.13, y, z - 0.13, x + 0.13, y + 0.5, z + 0.13, 0xbdb6ab, { esc: 1.6 });
    for (const [a, b] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) o.d.caja('liso', x + a - 0.01, y + 0.5, z + b - 0.01, x + a + 0.01, y + 1.15 + a, z + b + 0.01, 0x7a3f28);
  }
}

/* ---------- Edificios completos ---------- */

const PISO = 3.05;

/** Casa mexicana de uno a tres pisos. */
export function casa(o, { w, d, pisos, cim, r, puertaX, frente = 0, desnivel = 0, estrecha = false }) {
  const { b, d: det } = o, [muro, zoclo] = r.de(PINTURAS), x0 = -w / 2, x1 = w / 2, obraNegra = r.prob(0.14), reja = r.de(HERRERIA), marco = r.prob(0.7) ? 0xf6f1e6 : zoclo;
  const mat = obraNegra ? 'bloque' : 'estuco', esc = obraNegra ? 1.6 : 4, cM = obraNegra ? 0xd6cec2 : muro;
  if (cim > 0.04) b.caja('bloque', x0 - 0.02, -cim, -d - 0.02, x1 + 0.02, 0, 0.02, 0xcfc4b4, { esc: 1.6, sin: 'bt' });
  // Planta baja: zoclo de color y muro
  if (!obraNegra) { b.caja('estuco', x0, 0, -d, x1, 0.85, 0, zoclo, { sin: 'tb', pie: 0.78 }); b.caja('estuco', x0, 0.85, -d, x1, PISO, 0, muro, { sin: 'tb' }); }
  else b.caja('bloque', x0, 0, -d, x1, PISO, 0, cM, { esc: 1.6, sin: 'tb', pie: 0.8 });
  b.choque(x0, -cim - 1, -d, x1, PISO, 0); o.huella(x0, -d, x1, 0, 'casa');
  // Fachada
  const lado = puertaX > 0 ? 1 : -1, px = lado * (w / 2 - 1.05), libre = w - 2.3, porton = libre > 5.2 && !estrecha && desnivel < 0.5 && r.prob(0.55);
  puerta(o, px, 0, 1, 2.15, 0, r.de([0x5a3222, 0x2f3b46, 0x7b2d2d, 0xe9e4d8, 0x24594e]), r.prob(0.35));
  det.caja('liso', px - 0.85, 2.5, 0, px + 0.85, 2.62, 0.75, tono(cM, 0.92), { sin: 'n' });
  det.caja('liso', px - lado * 0.8 - 0.07, 1.85, 0, px - lado * 0.8 + 0.07, 2.07, 0.12, 0xfff2c4, { sin: 'n' });
  const xi = lado > 0 ? x0 : x0 + 2.2;
  if (porton) { const pw = 2.9, pc = xi + 0.35 + pw / 2; cortina(o, pc, 0, pw, 2.35, 0, r.de([0x3a4048, 0x8b3a2c, 0xe8e2d4, 0x2c5a50]), 0); const v = libre - pw - 0.6; if (v > 1.5) ventana(o, xi + pw + 0.6 + v / 2, 1, Math.min(1.5, v - 0.5), 1.15, 0, { marco, reja }); }
  else { const n = libre > 4.6 ? 2 : 1; for (let i = 0; i < n; i++) ventana(o, xi + (libre * (i + 0.5)) / n + 0.05, 1, 1.35, 1.2, 0, { marco, reja, toldo: r.prob(0.12) ? r.de([0xc5402f, 0x2f7d6b, 0x2c5fa8]) : null }); }
  // Escalones si el piso queda arriba de la banqueta
  if (desnivel > 0.17) { const n = Math.ceil(desnivel / 0.17); for (let i = 0; i < n; i++) b.solido('banqueta', px - 0.75, -desnivel - 0.4, i * 0.28, px + 0.75, -(i * desnivel) / n - 0.001, (i + 1) * 0.28, 0xddd5c8, { esc: 2.6, fino: true }); }
  if (r.prob(0.45)) o.pon('maceta', px - lado * 0.95, 0.0 - (desnivel > 0.17 ? desnivel : 0), 0.42, 0, r.entre(0.85, 1.1));
  // Pisos superiores
  let y = PISO, z1 = 0, z0 = -d, ax = x0, bx = x1;
  for (let p = 1; p < pisos; p++) {
    det.caja('liso', ax - 0.05, y - 0.12, z0, bx + 0.05, y + 0.06, z1 + 0.07, obraNegra ? 0xbfb7ab : zoclo, { sin: 'n' });
    const retiro = p === 1 && r.prob(0.4) ? 2.4 : 0, corte = p === 1 && !retiro && w > 8.5 && r.prob(0.4) ? w * 0.38 : 0;
    if (retiro || corte) { // Terraza sobre la planta baja
      const tx0 = ax, tx1 = bx, tz1 = z1; if (retiro) z1 -= retiro; if (corte) { if (r.prob(0.5)) ax += corte; else bx -= corte; }
      b.quad('estuco', [tx0, y, tz1], [tx1, y, tz1], [tx1, y, z0], [tx0, y, z0], 0xb5705a, [tx0 / 4, -tz1 / 4, tx1 / 4, -z0 / 4]);
      barandal(o, tx0 + 0.05, tx1 - 0.05, y, tz1 - 0.08, reja); b.choque(tx0, y, tz1 - 0.12, tx1, y + 0.95, tz1, true);
      if (r.prob(0.7)) o.pon('maceta', retiro ? r.entre(ax + 0.6, bx - 0.6) : (ax > tx0 ? tx0 + 0.7 : tx1 - 0.7), y, retiro ? tz1 - 0.6 : tz1 - 1, 0, 0.9);
    }
    const m2 = r.prob(0.25) && !obraNegra ? tono(muro, 0.9) : cM;
    b.caja(mat, ax, y, z0, bx, y + PISO - 0.1, z1, m2, { esc, sin: 'tb' }); b.choque(ax, y, z0, bx, y + PISO - 0.1, z1);
    o.en(0, y, z1, 0, () => {
      const a = bx - ax, n = a > 6.4 ? 2 : 1, balcon = !retiro && r.prob(0.5);
      for (let i = 0; i < n; i++) {
        const x = ax + (a * (i + 0.5)) / n;
        if (balcon && i === 0) { puerta(o, x, 0.05, 1.1, 2.1, 0, 0xe9e2d2); det.caja('estuco', x - 1.1, -0.08, 0, x + 1.1, 0.05, 0.85, zoclo, { sin: 'n' }); b.choque(x - 1.1, -0.08, 0, x + 1.1, 0.05, 0.85, true); barandal(o, x - 1.08, x + 1.08, 0.05, 0.82, reja); for (const s of [-1, 1]) o.en(x + s * 1.08, 0, 0.42, 1, () => barandal(o, -0.4, 0.4, 0.05, 0, reja)); }
        else ventana(o, x, 0.9, 1.3, 1.2, 0, { marco, reja: r.prob(0.4) ? reja : null });
      }
    });
    y += PISO - 0.1;
  }
  // Ventanas laterales y trasera
  for (const g of [1, 2, 3]) if (r.prob(0.75)) o.en(g === 1 ? x1 : g === 3 ? x0 : 0, 0, g === 2 ? -d : -d * 0.6, g, () => ventana(o, 0, 1.1, 1.1, 1, 0, { marco }));
  if (obraNegra) { b.quad('estuco', [ax, y, z1], [bx, y, z1], [bx, y, z0], [ax, y, z0], 0xc8c0b4, [0, 0, 2, 2]); varillas(o, ax, bx, z0, z1, y); o.pon('tinaco', (ax + bx) / 2, y, (z0 + z1) / 2, 0, 1, 0x2b2826); b.choqueCilindro((ax + bx) / 2, (z0 + z1) / 2, 0.55, y, y + 1.5); }
  else azotea(o, ax, z0, bx, z1, y, cM, zoclo, r);
}

/** Local comercial con cortinas, letrero pintado, toldo y mercancía. */
export function comercio(o, { w, d, pisos = 1, cim = 0, r, letra, puertaX = 1, desnivel = 0 }) {
  const { b, d: det } = o, [muro, zoclo] = r.de(PINTURAS), x0 = -w / 2, x1 = w / 2, H = 3.9;
  if (cim > 0.04) b.caja('bloque', x0 - 0.02, -cim, -d - 0.02, x1 + 0.02, 0, 0.02, 0xcfc4b4, { esc: 1.6, sin: 'bt' });
  b.caja('estuco', x0, 0, -d, x1, 0.6, 0, zoclo, { sin: 'tb', pie: 0.78 }); b.caja('estuco', x0, 0.6, -d, x1, H, 0, muro, { sin: 'tb' });
  b.choque(x0, -cim - 1, -d, x1, H, 0); o.huella(x0, -d, x1, 0, 'comercio');
  const n = Math.max(1, Math.floor((w - 0.6) / 3)), a = (w - 0.5) / n;
  for (let i = 0; i < n; i++) { const x = x0 + 0.25 + a * (i + 0.5); cortina(o, x, 0.02, a - 0.5, 2.45, 0, r.de([0xc9ccd0, 0x3b6ea8, 0xc8452f, 0xe8b93a, 0x3f8f74]), r.prob(0.72) ? r.entre(0.82, 0.93) : 0); }
  const lw = Math.min(w - 0.5, 6.4); letrero(o, letra, 0, 2.86, lw, 0.02, Math.min(lw / 6, 0.98));
  if (desnivel > 0.17) { const k = Math.ceil(desnivel / 0.17); for (let i = 0; i < k; i++) b.solido('banqueta', x0, -desnivel - 0.4, i * 0.28, x1, -(i * desnivel) / k - 0.001, (i + 1) * 0.28, 0xddd5c8, { esc: 2.6, fino: true }); }
  else if (r.prob(0.6)) { // Rejas de refresco y cajas afuera del local
    const x = r.prob(0.5) ? x0 + 0.7 : x1 - 0.7, alto = r.entero(1, 3);
    for (let k = 0; k < alto; k++) det.caja('liso', x - 0.3, k * 0.32, 0.15, x + 0.3, k * 0.32 + 0.29, 0.6, r.de([0xc5202f, 0xe8b01e, 0x2f6fd0, 0x3f8f4a]), {});
    b.choque(x - 0.3, 0, 0.15, x + 0.3, alto * 0.32, 0.6, true);
  }
  let y = H;
  for (let p = 1; p < pisos; p++) {
    det.caja('liso', x0 - 0.05, y - 0.08, -d, x1 + 0.05, y + 0.1, 0.1, zoclo, { sin: 'n' });
    b.caja('estuco', x0, y, -d, x1, y + PISO, 0, muro, { sin: 'tb' }); b.choque(x0, y, -d, x1, y + PISO, 0);
    o.en(0, y, 0, 0, () => { const k = Math.max(1, Math.round(w / 3.4)); for (let i = 0; i < k; i++) ventana(o, x0 + (w * (i + 0.5)) / k, 0.85, 1.4, 1.35, 0); });
    y += PISO;
  }
  azotea(o, x0, -d, x1, 0, y, muro, zoclo, r, { alto: 0.7 });
}

/** Hotel del centro: el edificio más alto, sirve de referencia para orientarse. */
export function hotel(o, { w, d, r }) {
  const { b, d: det } = o, x0 = -w / 2, x1 = w / 2, m = 0xf3dcc0, a = 0xc22a6a; let y = 4.2;
  b.caja('estuco', x0, 0, -d, x1, 4.2, 0, a, { sin: 'tb', pie: 0.8 }); b.choque(x0, -1, -d, x1, 4.2, 0); o.huella(x0, -d, x1, 0, 'comercio');
  cortina(o, 0, 0.02, 3.4, 2.7, 0, 0x33373d, 0.97); for (const s of [-1, 1]) ventana(o, s * (w / 2 - 2.4), 0.7, 2.6, 2, 0, { marco: 0xf6e7cf });
  letrero(o, 14, 0, 3.05, 6, 0.02, 1); det.caja('liso', -2.6, 2.86, 0, 2.6, 3.0, 1.9, 0xf6e7cf, { sin: 'n' }); b.choque(-2.6, 2.86, 0, 2.6, 3, 1.9, true);
  for (let p = 0; p < 4; p++) {
    det.caja('liso', x0 - 0.08, y - 0.08, -d - 0.08, x1 + 0.08, y + 0.12, 0.12, a, { sin: '' });
    b.caja('estuco', x0, y, -d, x1, y + PISO, 0, m, { sin: 'tb' });
    for (const [g, L, px, pz] of [[0, w, 0, 0], [1, d, x1, -d / 2], [2, w, 0, -d], [3, d, x0, -d / 2]]) o.en(px, y, pz, g, () => { const n = Math.round(L / 3.3); for (let i = 0; i < n; i++) ventana(o, -L / 2 + (L * (i + 0.5)) / n, 0.8, 1.3, 1.4, 0, { toldo: g === 0 ? 0xc22a6a : null }); });
    y += PISO;
  }
  b.choque(x0, 4.2, -d, x1, y, 0); azotea(o, x0, -d, x1, 0, y, m, a, r, { alto: 0.9 });
  // Letrero vertical en la esquina
  det.caja('liso', x1 - 0.05, 6, -1.2, x1 + 1.05, 15, -0.9, a, { sin: '' });
}

/** Portales: corredor techado con arcos por el que se puede caminar. */
export function portales(o, { L, fondo, r }) {
  const { b, d: det } = o, m = 0xf4e3c4, c = 0xb5533a, cant = 0xe2c59a, F = 4.4, H1 = 4.7, H2 = 8.6, n = 12, a = L / n, x0 = -L / 2, x1 = L / 2;
  b.caja('estuco', x0, 0, -fondo, x1, 0.8, -F, c, { sin: 'tb', pie: 0.8 }); b.caja('estuco', x0, 0.8, -fondo, x1, H1, -F, m, { sin: 'tb' });
  b.choque(x0, -1, -fondo, x1, H1, -F); b.choque(x0, H1 - 0.35, -F, x1, H1, 0);
  b.quad('estuco', [x0, H1 - 0.35, -F], [x1, H1 - 0.35, -F], [x1, H1 - 0.35, -0.55], [x0, H1 - 0.35, -0.55], 0xefe2c8, [0, 0, L / 4, 1]);
  for (let k = 0; k <= n; k++) { const x = x0 + k * a, e = k === 0 ? 0 : k === n ? -0.76 : -0.38; b.solido('estuco', x + e, 0, -0.62, x + e + 0.76, 2.75, 0, cant, { pie: 0.8, sin: 'bt', fino: true }); det.caja('liso', x + e - 0.07, 2.62, -0.69, x + e + 0.83, 2.8, 0.07, tono(cant, 0.9), { sin: '' }); det.caja('liso', x + e - 0.07, 0, -0.69, x + e + 0.83, 0.3, 0.07, tono(cant, 0.8), { sin: 'b' }); }
  for (let k = 0; k < n; k++) {
    const xa = x0 + k * a, xc = xa + a / 2, w = a - 0.76; arco(b, 'estuco', xc, w, 2.8, H1, -0.62, 0, m, { peralte: 0.62 });
    for (const s of [-1, 1]) b.caja('estuco', xc + s * (a / 2), 2.8, -0.62, xc + s * (w / 2), H1, 0, m, { sin: 'tb' });
    const f = [13, 7, 4, 1, 15, 16, 18, 12, 2, 19, 5, 0][k]; // Locales bajo el portal
    o.en(xc, 0, -F, 0, () => { cortina(o, 0, 0.02, a - 1.4, 2.5, 0, r.de([0x3b6ea8, 0xc8452f, 0x3f8f74, 0xe8b93a]), r.prob(0.8) ? 0.93 : 0); letrero(o, f, 0, 2.9, a - 0.9, 0.02); });
    o.en(xc, H1, 0, 0, () => { puerta(o, 0, 0.1, 1.2, 2.3, 0, 0x2f5d54); det.caja('estuco', -1.1, -0.06, 0, 1.1, 0.08, 0.7, cant, { sin: 'n' }); barandal(o, -1.08, 1.08, 0.08, 0.66, 0x26262b); det.caja('liso', -0.85, 2.45, 0, 0.85, 2.6, 0.14, cant, { sin: 'n' }); });
    if (k % 2) o.pon('mesa', xc, 0, -1.9, r() * 3);
  }
  b.caja('estuco', x0, H1, -fondo, x1, H2, 0, m, { sin: 'tb' }); b.choque(x0, H1, -fondo, x1, H2, 0); o.huella(x0, -fondo, x1, 0, 'portal');
  det.caja('liso', x0 - 0.1, H1 - 0.12, 0, x1 + 0.1, H1 + 0.08, 0.14, cant, { sin: 'n' }); det.caja('liso', x0 - 0.12, H2 - 0.15, 0, x1 + 0.12, H2 + 0.1, 0.22, cant, { sin: 'n' });
  azotea(o, x0, -fondo, x1, 0, H2, m, c, r, { alto: 0.8, cosas: false });
  // Remate central
  b.caja('estuco', -4, H2, -0.5, 4, H2 + 1.9, 0.05, m, { sin: 'b' }); arco(b, 'estuco', 0, 0.01, H2 + 1.9, H2 + 1.9, -0.5, 0.05, m); letrero(o, 13, 0, H2 + 0.5, 6.6, 0.06, 1.1);
  for (const x of [-4, 4]) b.cilindro('estuco', x, H2, -0.25, 0.4, 0.3, 2.6, 8, cant);
}

/* ---------- Lotificación ---------- */

/**
 * Llena un costado de la manzana con edificios hombro con hombro.
 * lado: 'n','s','e','o'. crear(o, datos) dibuja cada uno.
 */
export function lotificar(o, m, lado, { desde = 0, hasta = null, fondo = [12, 16], ancho = [7, 11], hueco = null, retiro = 0, retiroFijo = 0, semilla = 1, crear, separa = 0.12 }) {
  const r = azar(semilla * 131 + m.id * 977), B = 2.6, horiz = lado === 'n' || lado === 's';
  const L = (horiz ? m.x1 - m.x0 : m.z1 - m.z0) - 2 * B, fin = hasta ?? L, giro = { s: 0, e: 1, n: 2, o: 3 }[lado];
  let t = desde, i = 0;
  while (t < fin - 4.5) {
    let w = r.entre(...ancho); if (fin - t - w < ancho[0] * 0.8) w = fin - t; if (w > ancho[1] * 1.35) w /= 2;
    if (hueco && t < hueco[1] && t + w > hueco[0]) { if (hueco[0] - t > 4.5) w = hueco[0] - t; else { t = hueco[1]; continue; } }
    const c = t + w / 2, d = r.entre(...fondo), rt = retiroFijo || (retiro ? r.entre(0, retiro) : 0), ancho2 = w - separa;
    // Centro del frente en el mundo
    const x = horiz ? m.x0 + B + c : lado === 'e' ? m.x1 - B - rt : m.x0 + B + rt, z = horiz ? (lado === 'n' ? m.z0 + B + rt : m.z1 - B - rt) : m.z0 + B + c;
    const eje = [[1, 0], [0, -1], [-1, 0], [0, 1]][giro], at = [[0, -1], [-1, 0], [0, 1], [1, 0]][giro];
    const alt = (u, v) => suelo(x + eje[0] * u - at[0] * v, z + eje[1] * u - at[1] * v);
    const yi = alt(-ancho2 / 2, 0.6), yd = alt(ancho2 / 2, 0.6), y = Math.max(yi, yd) + 0.02, px = yd >= yi ? 1 : -1;
    let min = y; for (const u of [-0.5, 0, 0.5]) for (const v of [0, 0.5, 1]) min = Math.min(min, terreno(x + eje[0] * u * ancho2 + at[0] * d * v, z + eje[1] * u * ancho2 + at[1] * d * v));
    o.marco(x, y, z, giro);
    crear(o, { w: ancho2, d, cim: y - min + 0.5, r, puertaX: px, desnivel: y - alt(px * (ancho2 / 2 - 1.05), 0.6), i: i++, retiro: rt });
    t += w;
  }
}
void THREE;
