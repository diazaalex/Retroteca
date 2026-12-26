/** Valle agrícola entre las dos ciudades: parcelas sembradas, canal de riego, papalote, pacas y el puente. */
import * as THREE from 'three';
import { mezclaColor, tono } from './constructor.js';
import { superficie } from './calles.js';
import { PUENTE, cauce, terreno } from './trazo.js';
import { azar, TAU } from '../util.js';

/** Alto de la planta, colores [base, punta], separación entre surcos. */
const CULTIVOS = { maiz: [2.1, 0x4f7a2e, 0xa9b552, 2.4], trigo: [0.85, 0xb98f3f, 0xe6c46a, 1.25], cartamo: [1.0, 0x6a8a3a, 0xf09a22, 1.7], garbanzo: [0.55, 0x3f7a34, 0x8cbf5a, 1.5], chile: [0.7, 0x2f6a2c, 0xc8402a, 1.7], barbecho: [0.12, 0x7a5638, 0xa57b50, 1.6] };
const P = (x0, x1, z0, z1, k) => ({ x0, x1, z0, z1, k });
export const PARCELAS = [
  P(18, 100, 274, 362, 'trigo'), P(110, 194, 274, 362, 'maiz'), P(18, 100, 374, 462, 'cartamo'), P(110, 194, 374, 462, 'garbanzo'),
  P(-100, -18, 274, 362, 'maiz'), P(-196, -110, 274, 362, 'chile'), P(-100, -18, 374, 462, 'garbanzo'), P(-196, -110, 374, 462, 'trigo'),
];

export function parcela(o, p, i) {
  const { b, d } = o, [alto, c0, c1, sep] = CULTIVOS[p.k], r = azar(300 + i); o.marco(0, 0, 0, 0); const n = Math.floor((p.x1 - p.x0) / sep), y = (x, z) => terreno(x, z);
  superficie(b, 'tierra', [p.x0, (p.x0 + p.x1) / 2, p.x1], [p.z0, (p.z0 + p.z1) / 2, p.z1], (x, z) => y(x, z) + 0.01, mezclaColor(0x8a6240, c0, 0.3), 5);
  // Cada surco son dos planos en V con orilla irregular: de cerca se ven las plantas, de lejos el color del campo.
  for (let k = 0; k < n; k++) {
    const x = p.x0 + (k + 0.5) * sep, paso = 2.2, m = Math.floor((p.z1 - p.z0) / paso);
    for (const s of [-1, 1]) { const l = b.capa('lisoDoble'), v0 = l.p.length / 3; for (let j = 0; j <= m; j++) { const z = p.z0 + j * paso, h = alto * r.entre(0.72, 1.12), t = r.entre(0.8, 1.1); b.vertice(l, x, y(x, z), z, s * 0.5, 0.8, 0, 0, 0, tono(c0, 0.55 * t)); b.vertice(l, x + s * alto * r.entre(0.14, 0.26), y(x, z) + h, z + r.entre(-0.4, 0.4), s * 0.4, 0.9, 0, 0, 0, tono(c1, t)); if (j < m) { const q = v0 + j * 2; l.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } } }
  }
  // Puntas sueltas en la orilla que da al camino
  if (alto > 0.4) for (let k = 0; k < 170; k++) { const x = r.prob(0.5) ? r.entre(p.x0, p.x0 + 4) : r.entre(p.x1 - 4, p.x1), z = r.entre(p.z0, p.z1), h = alto * r.entre(0.8, 1.2), w = 0.09 + alto * 0.05, a = r() * TAU, cx = Math.cos(a) * w, cz = Math.sin(a) * w, l = d.capa('lisoDoble'), q = l.p.length / 3; d.vertice(l, x - cx, 0, z - cz, 0, 1, 0, 0, 0, tono(c0, 0.7)); d.vertice(l, x + cx, 0, z + cz, 0, 1, 0, 0, 0, tono(c0, 0.7)); d.vertice(l, x + cx * 0.7, h, z + cz * 0.7, 0, 1, 0, 0, 0, tono(c1, 1.05)); d.vertice(l, x - cx * 1.6, h * 0.86, z - cz * 1.6, 0, 1, 0, 0, 0, tono(c1, 0.95)); l.i.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  o.huella(p.x0, p.z0, p.x1, p.z1, 'campo-' + p.k);
}

export function detallesCampo(o, inst, col) {
  const { b, d } = o, r = azar(320); o.marco(0, 0, 0, 0);
  // Canal de riego con agua, a los dos lados de la carretera
  for (const [a, e] of [[-198, -13], [13, 196]]) { for (const s of [-1, 1]) { b.caja('banqueta', a, -0.2, 368 + s * 1.2, e, 0.42, 368 + s * 1.65, 0xd9d2c4, { esc: 2.6, sin: 'b' }); col.caja(a, -0.2, 368 + s * 1.2, e, 0.42, 368 + s * 1.65, true); } b.quad('vidrio', [a, 0.2, 369.2], [e, 0.2, 369.2], [e, 0.2, 366.8], [a, 0.2, 366.8], 0x3f7f86, [0, 0, 0, 0]); }
  // Papalote
  const px = 12.5, pz = 356; for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const f = (q) => 1.3 - q * 0.18, p = (q, s) => { const a = ((s + 0.5) / 4) * TAU; return [px + Math.cos(a) * f(q), q * 1.6, pz + Math.sin(a) * f(q)]; }; b.barra('liso', p(i, k), p(i + 1, k), 0.05, 0x9aa0a4, 4); b.barra('liso', p(i, k), p(i + 1, k + 1), 0.025, 0x9aa0a4, 4); } col.caja(px - 1, 0, pz - 1, px + 1, 9, pz + 1, true);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, c = Math.cos(a), s = Math.sin(a); b.quad('lisoDoble', [px + c * 0.35, 9.9 + s * 0.35, pz - 1], [px + c * 1.6 - s * 0.24, 9.9 + s * 1.6 + c * 0.24, pz - 0.9], [px + c * 1.6 + s * 0.24, 9.9 + s * 1.6 - c * 0.24, pz - 1.1], [px + c * 0.35, 9.9 + s * 0.35, pz - 1], 0xc9ced2); } b.quad('lisoDoble', [px, 9.5, pz + 0.3], [px, 9.7, pz + 2.2], [px, 10.5, pz + 2.4], [px, 10.1, pz + 0.3], 0xc8402a); b.cilindro('estuco', px + 5, -0.1, pz, 1.9, 1.9, 1.1, 16, 0xe2d8c4, { colT: 0x3f7f86 }); col.cilindro(px + 5, pz, 1.9, 0, 1);
  for (let i = 0; i < 26; i++) { const x = r.entre(-103, -108), z = r.entre(276, 460); if (Math.abs(z - 368) < 4) continue; inst.poner('paca', x, 0, z, r() * 3); col.cilindro(x, z, 0.75, 0, 1.45); }
}

/** Puente de la carretera sobre el cauce seco. */
export function puente(o, col) {
  const { b, d } = o, { z0, z1, y } = PUENTE; o.marco(0, 0, 0, 0); b.caja('banqueta', -7.9, y - 0.75, z0, 7.9, y - 0.01, z1, 0xcfc8ba, { esc: 2.6, sin: 't' }); col.caja(-7.9, y - 0.75, z0, 7.9, y, z1);
  for (const s of [-1, 1]) { b.solido('banqueta', s * 7.3, y, z0 - 2, s * 7.65, y + 0.85, z1 + 2, 0xe6dfd0, { esc: 2.6, sin: 'b', fino: true }); for (let z = z0; z <= z1; z += 4.5) d.caja('liso', s * 7.28, y + 0.2, z, s * 7.67, y + 0.62, z + 2.4, 0xc9bfa8, { sin: 'tb' }); d.barra('liso', [s * 7.47, y + 1.05, z0 - 2], [s * 7.47, y + 1.05, z1 + 2], 0.05, 0x1f5a48, 6); }
  for (const z of [z0 + 13, (z0 + z1) / 2, z1 - 13]) { for (const x of [-4.6, 0, 4.6]) { b.cilindro('banqueta', x, terreno(x, z) - 1, z, 0.55, 0.55, y - 0.7 - terreno(x, z) + 1, 10, 0xbdb5a6, { tapa: false }); col.cilindro(x, z, 0.55, terreno(x, z) - 1, y - 0.7); } b.caja('banqueta', -6.6, y - 1.25, z - 0.6, 6.6, y - 0.7, z + 0.6, 0xc6beae, { esc: 2.6, sin: 't' }); }
  void cauce; void THREE;
}
