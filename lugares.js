/** Lugares únicos de Nopalera: plaza, templo, tianguis, gasolinera, taller, cancha, escalinata, mirador. */
import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import letras from './letras.json';
import { tono } from './constructor.js';
import { ATLAS, LETREROS } from './texturas.js';
import { arco, barandal, lona, puerta, ventana, letrero } from './edificios.js';
import { suelo, terreno, ALTO_BANQUETA as B, CALLES_X, CALLES_Z, CIUDADES, LADO, LIMITES, ciudadEn, haySemaforo, viaEn } from './trazo.js';
import { PARCELAS } from './campo.js';
import { azar, TAU } from '../util.js';

const fuente = new FontLoader().parse(letras);
const PAPEL = [0xe8327c, 0x1fb5b0, 0xf6c21c, 0x7a3fb0, 0xf2701d, 0x3aa655, 0x2f6fd0];

/** Tira de papel picado entre dos puntos; cada pieza lleva flecos en zigzag. */
function papelPicado(o, a, b, r, cuelga = 0.7) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / 0.62), dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L, c = o.d;
  const pt = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * cuelga, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) {
    const p = pt((i + 0.5) / n), w = 0.24, col = PAPEL[i % PAPEL.length], l = c.capa('papel'), k = l.p.length / 3, h = 0.36;
    const v = (u, y, f) => c.vertice(l, p[0] + dx * u, p[1] - y, p[2] + dz * u, -dz, 0.3, dx, 0, f, tono(col, 1.25));
    v(-w, 0, 0); v(w, 0, 0); v(-w, h, 1); v(w, h, 1); l.i.push(k, k + 2, k + 3, k, k + 3, k + 1);
    for (let q = 0; q < 4; q++) { const u = -w + (q * w) / 2, m = l.p.length / 3; v(u, h, 1); v(u + w / 2, h, 1); v(u + w / 4, h + 0.13, 1.3); l.i.push(m, m + 2, m + 1); }
    if (i % 2 === 0) { const q = pt(Math.min(1, (i + 2) / n)), q0 = pt(i / n); c.barra('liso', q0, q, 0.008, 0xf2efe6, 3); }
  }
}

/* ---------- Plaza ---------- */

export function plaza(o, m) {
  const { b, d } = o, cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2, r = azar(51); o.marco(cx, B, cz, 0);
  // Kiosko octagonal con techo de lámina
  const R = 4.6, verde = 0x1f6b5c, cant = 0xe6c9a0, oct = (k, rad) => { const a = ((k + 0.5) * TAU) / 8; return [Math.sin(a) * rad, Math.cos(a) * rad]; };
  b.cilindro('estuco', 0, -0.1, 0, R + 0.1, R, 1.0, 8, cant, { colT: 0xb9684a, desde: TAU / 16, hasta: TAU + TAU / 16, esc: 4 }); b.cilindro('liso', 0, 0.8, 0, R + 0.16, R + 0.16, 0.1, 8, tono(cant, 0.85), { colT: 0xc07a58, desde: TAU / 16, hasta: TAU + TAU / 16 });
  b.choqueCilindro(0, 0, R * 0.94, -0.5, 0.9);
  for (let i = 0; i < 5; i++) for (const s of [0, 2]) { o.en(0, 0, 0, s, () => b.solido('banqueta', -1.3, -0.1, R * 0.9, 1.3, 0.75 - i * 0.15, R * 0.93 + (i + 1) * 0.32, 0xe0d2bc, { esc: 2.6, fino: true })); }
  for (let k = 0; k < 8; k++) {
    const [x, z] = oct(k, R - 0.35), [x2, z2] = oct(k + 1, R - 0.35);
    b.cilindro('liso', x, 0.9, z, 0.13, 0.1, 2.9, 8, verde); b.cilindro('liso', x, 0.9, z, 0.2, 0.16, 0.35, 8, tono(verde, 0.8)); b.cilindro('liso', x, 3.6, z, 0.1, 0.22, 0.22, 8, 0xe0b04a); b.choqueCilindro(x, z, 0.14, 0.9, 4);
    if (k !== 7 && k !== 3) { // Barandal salvo en las dos entradas
      const n = 9; d.barra('liso', [x, 1.75, z], [x2, 1.75, z2], 0.035, verde); d.barra('liso', [x, 1.05, z], [x2, 1.05, z2], 0.02, verde);
      for (let i = 1; i < n; i++) { const t = i / n; d.barra('liso', [x + (x2 - x) * t, 0.9, z + (z2 - z) * t], [x + (x2 - x) * t, 1.75, z + (z2 - z) * t], 0.014, verde, 4); }
      for (let i = 0; i <= 6; i++) { const t = i / 6; b.choqueCilindro(x + (x2 - x) * t, z + (z2 - z) * t, 0.12, 0.9, 1.75); }
    }
    d.barra('liso', [x, 3.82, z], [x2, 3.82, z2], 0.08, 0xe0b04a);
    // Techo en dos aguas de curva: gajos con costilla
    const e = [oct(k, R + 0.55), oct(k + 1, R + 0.55)], g = [oct(k, 1.5), oct(k + 1, 1.5)];
    b.quad('lisoDoble', [e[0][0], 3.8, e[0][1]], [e[1][0], 3.8, e[1][1]], [g[1][0], 5.2, g[1][1]], [g[0][0], 5.2, g[0][1]], k % 2 ? 0xc4452f : 0xf3e6c8);
    b.quad('lisoDoble', [g[0][0], 5.2, g[0][1]], [g[1][0], 5.2, g[1][1]], [0, 6.5, 0], [0, 6.5, 0], k % 2 ? 0xc4452f : 0xf3e6c8);
  }
  b.cilindro('liso', 0, 6.35, 0, 0.16, 0.02, 0.9, 8, 0xe0b04a);
  // Jardineras en los cuatro cuadrantes con naranjos encalados
  const J = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [sx, sz] of J) {
    const x0 = sx * 9, x1 = sx * 26, z0 = sz * 8.5, z1 = sz * 25, a = [Math.min(x0, x1), Math.max(x0, x1)], c = [Math.min(z0, z1), Math.max(z0, z1)];
    b.solido('estuco', a[0], -0.2, c[0], a[1], 0.42, c[1], cant, { sin: 'bt', fino: true, pie: 0.85 });
    b.caja('tierra', a[0] + 0.25, 0, c[0] + 0.25, a[1] - 0.25, 0.4, c[1] - 0.25, 0x7f9a4a, { sin: 'nseob', esc: 5 });
    for (const [p, q, s, t] of [[a[0], c[0], a[1], c[0] + 0.28], [a[0], c[1] - 0.28, a[1], c[1]], [a[0], c[0], a[0] + 0.28, c[1]], [a[1] - 0.28, c[0], a[1], c[1]]]) b.quad('liso', [p, 0.425, t], [s, 0.425, t], [s, 0.425, q], [p, 0.425, q], tono(cant, 1.05));
    const mx = (a[0] + a[1]) / 2, mz = (c[0] + c[1]) / 2;
    for (const [u, v] of [[-5.6, -5.2], [5.6, -5.2], [-5.6, 5.2], [5.6, 5.2]]) { o.pon('naranjo', mx + u, 0.4, mz + v, r() * TAU, r.entre(1.15, 1.4)); b.choqueCilindro(mx + u, mz + v, 0.16, 0.4, 2.2); }
    o.pon('palma', mx, 0.35, mz, r() * TAU, r.entre(1, 1.25)); b.choqueCilindro(mx, mz, 0.24, 0.4, 7);
    for (let i = 0; i < 9; i++) o.pon(r.prob(0.5) ? 'agave' : 'nopal', mx + r.entre(-7, 7), 0.4, mz + r.entre(-6.5, 6.5), r() * TAU, r.entre(0.6, 0.95));
    // Bancas viendo a los andadores
    for (const u of [-4, 4]) { o.pon('banca', mx + u, 0, z0 - sz * 0.75, sz > 0 ? Math.PI : 0); b.choque(mx + u - 0.85, 0, z0 - sz * 0.75 - 0.25, mx + u + 0.85, 0.46, z0 - sz * 0.75 + 0.25, true); o.pon('banca', x0 - sx * 0.75, 0, mz + u, sx > 0 ? -Math.PI / 2 : Math.PI / 2); b.choque(x0 - sx * 0.75 - 0.25, 0, mz + u - 0.85, x0 - sx * 0.75 + 0.25, 0.46, mz + u + 0.85, true); }
    for (const [u, v] of [[x0 - sx * 1, z0 - sz * 1], [x1 + sx * 1.2, z0 - sz * 1], [x0 - sx * 1, z1 + sz * 1.2]]) { o.pon('farola', u, 0, v, r() * 3); b.choqueCilindro(u, v, 0.16, 0, 3); }
    o.pon('bote', x0 - sx * 1.1, 0, z0 + sz * 9.8); b.choqueCilindro(x0 - sx * 1.1, z0 + sz * 9.8, 0.26, 0, 0.8);
  }
  // Papel picado del kiosko a las farolas
  for (const [sx, sz] of J) { const [x, z] = [sx * 3.4, sz * 3.4]; papelPicado(o, [x, 3.75, z], [sx * 8, 3.5, sz * 7.5], r, 0.3); }
  for (const s of [-1, 1]) { papelPicado(o, [-8, 3.6, s * 7.5], [8, 3.6, s * 7.5], r, 0.55); papelPicado(o, [-8, 3.6, s * 16], [8, 3.6, s * 16], r, 0.55); }
  // Letras monumentales con el nombre de la ciudad, viendo al norte (a la avenida)
  const txt = 'NOPALERA', col = [0xe8327c, 0xf2701d, 0xf6c21c, 0x3aa655, 0x1fb5b0, 0x2f6fd0, 0x7a3fb0, 0xe0402f]; let x = 0;
  const gs = [...txt].map((ch, i) => { const g = new TextGeometry(ch, { font: fuente, size: 1.75, depth: 0.5, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 }); g.computeBoundingBox(); const w = g.boundingBox.max.x - g.boundingBox.min.x; g.translate(-g.boundingBox.min.x + x, 0, 0); const q = [g, col[i], x, w]; x += w + 0.22; return q; });
  const L = x - 0.22; o.en(0, 0, 27.6, 0, () => { b.solido('estuco', -L / 2 - 0.5, -0.1, -0.7, L / 2 + 0.5, 0.35, 0.7, 0xf3ead6, { fino: true, pie: 0.85 }); for (const [g, k, gx, w] of gs) { b.geom('liso', g, k, { x: -L / 2, y: 0.36, z: -0.25 }); b.choque(gx - L / 2, 0.35, -0.3, gx - L / 2 + w, 2.15, 0.3, true); } });
  // Carritos de la plaza
  carrito(o, -19, 28.2, 2, 18, 0x7fd4e8, r); carrito(o, 19.5, 28.2, 2, 9, 0xd8261f, r);
  o.pon('mesa', 23.5, 0, 28.4, 0.4); o.pon('mesa', -23, 0, 28.4, 1);
  o.huella(-R, -R, R, R, 'kiosko'); for (const [sx, sz] of J) o.huella(sx * 9, sz * 8.5, sx * 26, sz * 25, 'jardin');
}

/** Puesto con ruedas, parrilla, sombrilla y letrero. */
function carrito(o, x, z, g, rot, col, r) {
  o.en(x, 0, z, g, () => {
    const { b, d } = o; b.solido('liso', -1.3, 0.42, -0.5, 1.3, 1.02, 0.5, col, { fino: true, sin: '' }); b.choque(-1.3, 0, -0.5, 1.3, 0.42, 0.5, true); d.caja('liso', -1.4, 1.02, -0.6, 1.4, 1.08, 0.6, 0xd6dade, { sin: '' });
    for (const u of [-0.9, 0.9]) for (const s of [-1, 1]) d.geom('liso', new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), 0x26262a, { x: u, y: 0.28, z: s * 0.5, rx: Math.PI / 2 });
    d.caja('vidrio', -0.4, 1.08, 0.05, 1.2, 1.4, 0.5, 0x5a6a72); d.caja('liso', -1.2, 1.08, -0.35, -0.5, 1.2, 0.35, 0x33363a); for (let i = 0; i < 5; i++) d.geom('liso', new THREE.CapsuleGeometry(0.035, 0.22, 2, 6), 0xb8472a, { x: -1.08 + i * 0.11, y: 1.23, z: 0, rx: Math.PI / 2 });
    for (const u of [-1.3, 1.3]) for (const w of [-0.5, 0.5]) d.caja('liso', u - 0.02, 1.02, w - 0.02, u + 0.02, 2.3, w + 0.02, 0xd6dade);
    lona(o, 0, 2.6, 3, 1, 0.3, 0, col); o.en(0, 0, 0, 2, () => lona(o, 0, 2.6, 3, 1, 0.3, 0, col)); letrero(o, rot, 0, 0.46, 2.4, 0.5, 0.42); o.pon('bote', 1.9, 0, 0.3); b.choqueCilindro(1.9, 0.3, 0.26, 0, 0.8); r();
  });
}

/* ---------- Templo ---------- */

export function templo(o, m) {
  const { b, d } = o, blanco = 0xfbf5e8, cant = 0xdcb283, azulejo = 0x1f7f9c, r = azar(52);
  o.marco(m.x0 + 36, B, (m.z0 + m.z1) / 2, 1); // El frente mira al este, hacia la plaza
  const W = 13, F = 31, H = 9.2;
  b.caja('estuco', -W / 2, 0, -F, W / 2, H, 0, blanco, { sin: 'tb', pie: 0.86 }); b.choque(-W / 2, -1, -F, W / 2, H, 0); o.huella(-W / 2, -F, W / 2, 0, 'templo');
  // Bóveda de cañón
  for (let i = 0; i < 12; i++) { const p = (k) => { const a = Math.PI - (k / 12) * Math.PI; return [Math.cos(a) * W / 2, H + Math.sin(a) * 2.6]; }, [ax, ay] = p(i), [bx, by] = p(i + 1); b.quad('estuco', [ax, ay, 0], [bx, by, 0], [bx, by, -F], [ax, ay, -F], tono(blanco, 0.95), [0, i * 0.4, F / 4, (i + 1) * 0.4]); b.quad('estuco', [bx, H, -F], [ax, H, -F], [ax, ay, -F], [bx, by, -F], blanco); }
  // Contrafuertes y ventanas laterales
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -5 - i * 5.4; b.solido('estuco', s * W / 2, 0, z - 0.6, s * (W / 2 + 1.1), 5.6, z + 0.6, blanco, { pie: 0.86, fino: true }); if (i < 4) o.en(s * W / 2, 0, z - 2.7, s > 0 ? 1 : 3, () => { arcoVentana(o, 0, 4.4, 1.3, 1.5, 0, cant); }); }
  // Cúpula
  const zc = -23; b.cilindro('estuco', 0, H, zc, 4.4, 4.3, 3.6, 8, blanco, { tapa: false, esc: 4 }); b.cilindro('liso', 0, H + 3.5, zc, 4.6, 4.6, 0.3, 8, cant);
  const cup = new THREE.SphereGeometry(4.3, 24, 9, 0, TAU, 0, Math.PI / 2); b.geom('liso', cup, azulejo, { y: H + 3.8, z: zc, deg: 0xf0bb3a }); b.cilindro('estuco', 0, H + 8, zc, 0.8, 0.7, 1.5, 8, blanco); b.geom('liso', new THREE.SphereGeometry(0.75, 10, 5, 0, TAU, 0, Math.PI / 2), azulejo, { y: H + 9.5, z: zc }); cruz(b, 0, H + 10.2, zc, 1.3);
  // Fachada: portada de cantera con arco, coro y remate mixtilíneo
  b.caja('estuco', -4.4, 0, 0, 4.4, 11.4, 0.7, blanco, { sin: 'nb', pie: 0.86 }); b.choque(-4.4, 0, 0, 4.4, 11.4, 0.7);
  const rem = [[-4.4, 11.4], [-3.6, 12.3], [-2.6, 12.5], [-2, 13.5], [-1, 14.2], [0, 14.5], [1, 14.2], [2, 13.5], [2.6, 12.5], [3.6, 12.3], [4.4, 11.4]];
  for (let i = 0; i < 10; i++) { const [ax, ay] = rem[i], [bx, by] = rem[i + 1]; b.quad('estuco', [ax, 11.4, 0.7], [bx, 11.4, 0.7], [bx, by, 0.7], [ax, ay, 0.7], blanco, [ax / 4, 2.85, bx / 4, by / 4]); b.quad('estuco', [bx, 11.4, 0], [ax, 11.4, 0], [ax, ay, 0], [bx, by, 0], blanco); b.quad('liso', [ax, ay, 0.85], [bx, by, 0.85], [bx, by, -0.1], [ax, ay, -0.1], cant); b.quad('liso', [ax, ay - 0.22, 0.85], [bx, by - 0.22, 0.85], [bx, by, 0.85], [ax, ay, 0.85], cant); }
  cruz(b, 0, 14.4, 0.35, 1.7);
  arco(b, 'estuco', 0, 2.9, 3.3, 5.6, 0.7, 1.05, cant, { seg: 12 }); for (const s of [-1, 1]) { b.caja('estuco', s * 1.45, 0, 0.7, s * 2.2, 5.6, 1.05, cant, { sin: 'nb', pie: 0.85 }); b.cilindro('estuco', s * 2.75, 0, 1.05, 0.34, 0.28, 5.5, 10, cant); b.caja('liso', s * 2.25, 5.5, 0.7, s * 3.25, 5.95, 1.5, tono(cant, 0.95), { sin: 'n' }); b.caja('liso', s * 2.3, 0, 0.7, s * 3.2, 0.5, 1.5, tono(cant, 0.85), { sin: 'nb' }); b.choque(s * 1.45, 0, 0.7, s * 3.2, 5.6, 1.45, true); }
  b.caja('liso', -3.4, 5.95, 0.7, 3.4, 6.3, 1.55, cant, { sin: 'n' });
  for (const s of [-1, 1]) o.en(s * 0.73, 0, 0.72, 0, () => puerta(o, 0, 0, 1.4, 3.3, 0, 0x6a3d22)); d.quad('liso', [-1.45, 3.3, 0.74], [1.45, 3.3, 0.74], [1.45, 4.8, 0.74], [-1.45, 4.8, 0.74], 0x5a3018);
  arcoVentana(o, 0, 7.4, 1.9, 1.7, 0.7, cant); for (let i = 0; i < 4; i++) b.solido('banqueta', -4 + i * 0.3, -0.1, 0.7, 4 - i * 0.3, 0.15 * (i + 1) - 0.15, 3.1 - i * 0.4, 0xe6d6bc, { esc: 2.6, fino: true });
  // Torres campanario
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 4.4 : -9.2, x1 = x0 + 4.8, c = (x0 + x1) / 2; b.solido('estuco', x0, 0, -4.4, x1, 12.4, 0.4, blanco, { sin: 'b', pie: 0.86 });
    b.caja('liso', x0 - 0.18, 11.9, -4.58, x1 + 0.18, 12.4, 0.58, cant, { sin: '' }); b.caja('liso', x0 - 0.1, 0, -4.5, x1 + 0.1, 0.9, 0.5, tono(cant, 0.88), { sin: 'b' });
    arcoVentana(o, c, 5.4, 1, 1.4, 0.4, cant);
    for (let g = 0; g < 4; g++) o.en(c, 12.4, -2, g, () => { for (const u of [-1, 1]) b.caja('estuco', u * 0.85, 0, 1.35, u * 1.9, 4.2, 1.9, blanco, { sin: 'b' }); arco(b, 'estuco', 0, 1.7, 2.5, 4.2, 1.35, 1.9, blanco); b.caja('liso', -2.1, 4.2, -2.1, 2.1, 4.55, 2.1, cant, { sin: '' }); d.caja('liso', -0.85, 0, 1.6, 0.85, 0.5, 1.72, cant, { sin: 'b' }); });
    b.choque(x0, 12.4, -4.4, x1, 17, 0.4); const camp = new THREE.LatheGeometry([[0.02, 1.1], [0.25, 1.05], [0.34, 0.6], [0.42, 0.25], [0.62, 0]].map((p) => new THREE.Vector2(...p)), 12); d.geom('liso', camp, 0xb8863a, { x: c, y: 14.3, z: -2 }); d.barra('liso', [c - 1.4, 15.45, -2], [c + 1.4, 15.45, -2], 0.07, 0x5a3a22);
    b.cilindro('estuco', c, 16.95, -2, 1.7, 1.6, 0.9, 8, blanco); b.geom('liso', new THREE.SphereGeometry(1.65, 16, 7, 0, TAU, 0, Math.PI / 2), azulejo, { x: c, y: 17.85, z: -2, deg: 0xf0bb3a }); b.cilindro('liso', c, 19.4, -2, 0.25, 0.12, 0.6, 8, cant); cruz(b, c, 19.9, -2, 1);
  }
  // Atrio: barda baja, árboles y farolas
  const Z = 25.2, A = 29; for (const s of [-1, 1]) { b.solido('estuco', s * 3.2, 0, Z, s * A, 1.0, Z + 0.4, blanco, { sin: 'b', fino: true, pie: 0.85 }); b.caja('liso', s * 3.2, 1, Z - 0.05, s * A, 1.12, Z + 0.45, cant, { sin: 'b' }); b.solido('estuco', s * 3, 0, Z - 0.3, s * 3.9, 2.2, Z + 0.7, blanco, { sin: 'b', fino: true, pie: 0.85 }); b.cilindro('liso', s * 3.45, 2.2, Z + 0.2, 0.7, 0, 0.8, 4, cant); }
  for (const s of [-1, 1]) for (const z of [7, 14, 21]) { b.cilindro('estuco', s * 11, -0.1, z, 1.7, 1.7, 0.5, 12, cant, { colT: 0x7f9a4a }); b.choqueCilindro(s * 11, z, 1.65, 0, 0.42); o.pon(z === 14 ? 'mezquite' : 'naranjo', s * 11, 0.35, z, r() * TAU, z === 14 ? 1.15 : 1.3); b.choqueCilindro(s * 11, z, 0.17, 0.4, 2); o.pon('farola', s * 4.6, 0, z + 1); b.choqueCilindro(s * 4.6, z + 1, 0.16, 0, 3); o.pon('banca', s * 7.4, 0, z, s > 0 ? -Math.PI / 2 : Math.PI / 2); b.choque(s * 7.4 - 0.27, 0, z - 0.88, s * 7.4 + 0.27, 0.46, z + 0.88, true); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.pon('palma', s * 17, 0, 2 - i * 9, r() * 6, r.entre(1.1, 1.4)), b.choqueCilindro(s * 17, 2 - i * 9, 0.26, 0, 8);
  for (let i = 0; i < 6; i++) papelPicado(o, [-4.6, 3.6, 5 + i * 3.4], [4.6, 3.6, 5 + i * 3.4], r, 0.4);
}
function cruz(c, x, y, z, h) { const k = 0xe0b04a, w = h * 0.05; c.caja('liso', x - w, y, z - w, x + w, y + h, z + w, k, { sin: '' }); c.caja('liso', x - h * 0.3, y + h * 0.6, z - w, x + h * 0.3, y + h * 0.6 + w * 2, z + w, k, { sin: '' }); }
function arcoVentana(o, x, y, w, h, z, cant) {
  const { b, d } = o; b.quad('vidrio', [x - w / 2, y, z + 0.02], [x + w / 2, y, z + 0.02], [x + w / 2, y + h, z + 0.02], [x - w / 2, y + h, z + 0.02], 0x2a3a4e, [0.6, 0, 0.6, 0]);
  const l = b.capa('vidrio'), k = b.vertice(l, x, y + h, z + 0.02, 0, 0, 1, 0, 0, [0.03, 0.05, 0.09]); for (let i = 0; i <= 8; i++) b.vertice(l, x + Math.cos((i / 8) * Math.PI) * w / 2, y + h + Math.sin((i / 8) * Math.PI) * w / 2, z + 0.02, 0, 0, 1, 0, 0, [0.03, 0.05, 0.09]); for (let i = 0; i < 8; i++) l.i.push(k, k + 1 + i, k + 2 + i);
  const g = 0.17; for (const s of [-1, 1]) d.caja('liso', x + s * w / 2, y - 0.1, z, x + s * (w / 2 + g), y + h, z + 0.14, cant, { sin: 'n' });
  for (let i = 0; i < 8; i++) { const p = (t, q) => [x + Math.cos((t / 8) * Math.PI) * q, y + h + Math.sin((t / 8) * Math.PI) * q], a = p(i, w / 2), e = p(i + 1, w / 2), f = p(i + 1, w / 2 + g), q = p(i, w / 2 + g); d.quad('liso', [...a, z + 0.14], [...q, z + 0.14], [...f, z + 0.14], [...e, z + 0.14], cant); d.quad('liso', [...q, z + 0.14], [...q, z], [...f, z], [...f, z + 0.14], cant); }
  d.caja('liso', x - w / 2 - 0.3, y - 0.28, z, x + w / 2 + 0.3, y - 0.08, z + 0.24, cant, { sin: 'n' }); d.caja('liso', x - 0.03, y, z, x + 0.03, y + h + w / 2, z + 0.06, 0x2a2420, { sin: 'n' }); d.caja('liso', x - w / 2, y + h - 0.03, z, x + w / 2, y + h + 0.03, z + 0.06, 0x2a2420, { sin: 'n' });
}

/* ---------- Tianguis ---------- */

export function tianguis(o, m) {
  const { b, d } = o, r = azar(53), cx = (m.x0 + m.x1) / 2; o.marco(cx, B, m.z0 + 40, 0);
  const cols = [0xd8336f, 0x2a8fd0, 0xf2b01e, 0x2fa36a, 0xe2571f, 0x7a48b8, 0x16a3a3];
  for (let f = 0; f < 4; f++) for (let i = 0; i < 7; i++) {
    const x = -20.4 + i * 6.8, z = -14 + f * 10.5, w = 5.6, h = r.entre(2.45, 2.75), c = r.de(cols); if (r.prob(0.08)) continue;
    for (const u of [-1, 1]) for (const v of [-1, 1]) { b.cilindro('liso', x + u * w / 2, 0, z + v * 1.7, 0.03, 0.03, h - (v > 0 ? 0.3 : 0), 5, 0xb9bdc0, { tapa: false }); b.choqueCilindro(x + u * w / 2, z + v * 1.7, 0.05, 0, h); }
    // Lona con pancita: 4x3 cuadros
    const y = (u, v) => h - (v + 1) * 0.15 - 0.22 * (1 - u * u) * (1 - v * v), P = (u, v) => [x + u * (w / 2 + 0.3), y(u, v), z + v * 2.1];
    for (let a = 0; a < 4; a++) for (let e = 0; e < 3; e++) { const u0 = -1 + a / 2, u1 = u0 + 0.5, v0 = -1 + (e * 2) / 3, v1 = v0 + 2 / 3; b.quad('lisoDoble', P(u0, v1), P(u1, v1), P(u1, v0), P(u0, v0), tono(c, 1 - 0.05 * ((a + e) % 2))); }
    // Mesa con mercancía
    b.solido('liso', x - w / 2 + 0.2, 0, z - 0.55, x + w / 2 - 0.2, 0.86, z + 0.55, tono(r.de(cols), 0.8), { fino: true }); const tipo = r.entero(0, 2);
    for (let q = 0; q < 9; q++) for (let s = 0; s < 3; s++) {
      const px = x - w / 2 + 0.55 + q * 0.56, pz = z - 0.35 + s * 0.35;
      if (tipo === 0) { if (s === 0) d.caja('liso', px - 0.22, 0.86, z - 0.5, px + 0.22, 1.0, z + 0.5, 0x9a6b3e); for (let t = 0; t < 2; t++) d.geom('liso', new THREE.IcosahedronGeometry(0.085, 0), [0xe03a26, 0xf39a1e, 0x6aa838, 0xf2d43a, 0x8a2f6a][q % 5], { x: px + (t - 0.5) * 0.18, y: 1.05, z: pz }); }
      else if (tipo === 1) d.caja('liso', px - 0.2, 0.86, pz - 0.14, px + 0.2, 0.92 + r() * 0.12, pz + 0.14, r.de([...cols, 0xf4f0e6, 0x2a2a30]));
      else if (r.prob(0.8)) d.cilindro('liso', px, 0.86, pz, 0.09, 0.13, r.entre(0.14, 0.3), 7, r.de([0xb85a34, 0x2a6fb0, 0xf0e4cc, 0x3f8f5a]), { colT: 0x33241c });
    }
    if (tipo === 1 && r.prob(0.7)) for (let q = 0; q < 6; q++) d.quad('papel', [x - 2.2 + q * 0.8, h - 0.75, z - 1.68], [x - 1.6 + q * 0.8, h - 0.75, z - 1.68], [x - 1.6 + q * 0.8, h - 1.5, z - 1.68], [x - 2.2 + q * 0.8, h - 1.5, z - 1.68], r.de(cols), [0, 0, 1, 0.5]);
  }
  o.huella(-24, -17, 24, 21, 'mercado'); for (const x of [-26.5, 26.5]) { o.pon('mezquite', x, 0, 24, r() * 6, 1.1); b.choqueCilindro(x, 24, 0.22, 0, 2); }
}

/* ---------- Gasolinera ---------- */

/** Gasolinera; giro 3 mira al oeste, giro 1 al este. Las bombas quedan en (x, z) ± 6 a lo largo de la calle. */
export function gasolinera(o, x0, z0, giro) {
  const { b, d } = o, mor = 0x5b2a86, am = 0xf4b92c; o.marco(x0, B, z0, giro);
  b.caja('liso', -11, 5.2, -5, 11, 6.1, 5, 0xf6f2ea, { sin: '' }); b.caja('liso', -11.05, 5.45, -5.05, 11.05, 5.85, 5.05, mor, { sin: 'tb' }); b.caja('liso', -11.1, 5.36, -5.1, 11.1, 5.45, 5.1, am, { sin: 't' }); b.choque(-11, 5.2, -5, 11, 6.1, 5);
  letrero(o, 11, 0, 5.05, 7, 5.06, 1.15);
  for (const x of [-6, 6]) {
    b.solido('liso', x - 2.6, -0.1, -0.7, x + 2.6, 0.16, 0.7, am, { fino: true }); for (const u of [-2, 2]) { b.cilindro('liso', x + u, 0.1, 0, 0.2, 0.2, 5.2, 10, 0xf6f2ea, { tapa: false }); b.choqueCilindro(x + u, 0, 0.22, 0, 5.2); }
    b.solido('liso', x - 0.5, 0.16, -0.32, x + 0.5, 1.95, 0.32, 0xf3f1ec, { fino: true }); for (const s of [0, 2]) o.en(x, 0, 0, s, () => { d.caja('liso', -0.42, 1.25, 0.32, 0.42, 1.8, 0.35, 0x24303a, { sin: 'n' }); d.caja('liso', -0.5, 0.75, 0.32, 0.5, 1.1, 0.34, mor, { sin: 'n' }); for (const u of [-0.56, 0.56]) { d.caja('liso', u - 0.05, 0.9, -0.1, u + 0.05, 1.3, 0.14, u < 0 ? 0x2f8f4a : 0xc8302a); d.barra('liso', [u, 0.95, 0], [u * 1.5, 0.35, 0.15], 0.02, 0x1e1e22, 4); d.barra('liso', [u * 1.5, 0.35, 0.15], [u, 0.25, 0.1], 0.02, 0x1e1e22, 4); } });
  }
  // Tienda
  b.caja('estuco', -8, 0, -17, 8, 4, -11, 0xf6f2ea, { sin: 'tb', pie: 0.85 }); b.choque(-8, -1, -17, 8, 4, -11); o.huella(-8, -17, 8, -11, 'comercio'); o.huella(-11, -5, 11, 5, 'comercio');
  o.en(0, 0, -11, 0, () => { for (const x of [-5, 0, 5]) ventana(o, x, 0.45, 3.8, 2.2, 0, { marco: mor }); d.caja('liso', -8.05, 3.1, 0, 8.05, 3.9, 0.12, mor, { sin: 'n' }); d.caja('liso', -8.05, 3, 0, 8.05, 3.1, 0.14, am, { sin: 'n' }); }); b.quad('estuco', [-8, 4, -11], [8, 4, -11], [8, 4, -17], [-8, 4, -17], 0xd9d3c8, [0, 0, 4, 1.5]); o.pon('cooler', 3, 4, -14);
  // Tótem de precios
  b.caja('liso', 13, 0, 5, 13.5, 7.5, 7.2, mor, { sin: 'b' }); b.choque(13, 0, 5, 13.5, 7.5, 7.2); for (const s of [1, 3]) o.en(13.25, 0, 6.1, s, () => letrero(o, 11, 0, 6.2, 2, 0.26, 0.6)); for (let i = 0; i < 3; i++) d.caja('liso', 12.94, 2.6 + i * 1.05, 5.2, 13.56, 3.4 + i * 1.05, 7, [0x2f8f4a, 0xc8302a, 0x26262b][i], { sin: '' });
  for (const x of [-9.5, 9.7]) { o.pon('bote', x, 0, -10); b.choqueCilindro(x, -10, 0.26, 0, 0.8); }
}

/* ---------- Taller y cancha ---------- */

export function tallerYCancha(o, m) {
  const { b, d } = o, r = azar(54); o.marco(m.x0 + 15, B, m.z0 + 17, 0); // Taller: nave de lámina abierta al sur
  const az = 0x2c5fa8, W = 24, F = 13; b.caja('bloque', -W / 2, 0, -F, W / 2, 4.6, -F + 0.25, 0xe2dace, { esc: 1.6, sin: 'b' }); for (const s of [-1, 1]) b.caja('bloque', s * W / 2, 0, -F, s * (W / 2 - 0.25), 4.6, 0, 0xe2dace, { esc: 1.6, sin: 'b' });
  b.choque(-W / 2, -1, -F, W / 2, 4.6, -F + 0.25); for (const s of [-1, 1]) b.choque(s * W / 2, -1, -F, s * (W / 2 - 0.25), 4.6, 0); o.huella(-W / 2, -F, W / 2, 0, 'comercio');
  b.quad('lamina', [-W / 2 - 0.5, 4.5, 0.9], [W / 2 + 0.5, 4.5, 0.9], [W / 2 + 0.5, 5.9, -F / 2], [-W / 2 - 0.5, 5.9, -F / 2], 0xcfd6da, [0, 0, 24, 5]); b.quad('lamina', [W / 2 + 0.5, 4.5, -F - 0.5], [-W / 2 - 0.5, 4.5, -F - 0.5], [-W / 2 - 0.5, 5.9, -F / 2], [W / 2 + 0.5, 5.9, -F / 2], 0xcfd6da, [0, 0, 24, 5]); b.choque(-W / 2 - 0.5, 4.5, -F - 0.5, W / 2 + 0.5, 5.0, 0.9);
  b.quad('lisoDoble', [W / 2 + 0.5, 4.48, 0.9], [-W / 2 - 0.5, 4.48, 0.9], [-W / 2 - 0.5, 4.48, -F], [W / 2 + 0.5, 4.48, -F], 0x7f8488);
  b.caja('liso', -W / 2, 3.5, -0.1, W / 2, 4.5, 0.1, az, { sin: '' }); b.choque(-W / 2, 3.5, -0.1, W / 2, 4.5, 0.1); letrero(o, 3, -5.5, 3.52, 5.7, 0.1); letrero(o, 8, 5.5, 3.52, 5.7, 0.1); for (const x of [-4, 4]) { b.cilindro('liso', x, 0, 0, 0.12, 0.12, 3.5, 8, az, { tapa: false }); b.choqueCilindro(x, 0, 0.14, 0, 3.5); }
  b.caja('banqueta', -W / 2, -0.1, -F, W / 2, 0.02, 0.6, 0xb9b3aa, { esc: 2.6, sin: 'b' }); for (const x of [-9.8, -8.9, 9.6]) { o.pon('llantas', x, 0, r.entre(-2, -0.8), r() * 3); b.choqueCilindro(x, -1.4, 0.4, 0, 0.9); }
  // Banco de trabajo, tablero de herramienta, elevador y tambos
  b.solido('liso', -11, 0, -12.6, -3, 0.92, -11.8, 0x6b4a30, { fino: true }); d.caja('liso', -10.5, 1.2, -12.74, -3.5, 2.6, -12.68, 0xd8a83a, { sin: 'n' }); for (let i = 0; i < 16; i++) d.caja('liso', -10.2 + i * 0.42, 1.4 + (i % 3) * 0.1, -12.68, -10.1 + i * 0.42, 2.1 + (i % 4) * 0.1, -12.62, 0x3a3f46); for (let i = 0; i < 6; i++) d.caja('liso', -10.5 + i * 1.2, 0.92, -12.5, -10 + i * 1.2, 1.12 + (i % 2) * 0.1, -12, r.de([0xc8302a, 0x2f6fd0, 0x3a3f46]));
  for (const x of [1.4, 5.2]) { b.solido('liso', x - 0.2, 0, -7.4, x + 0.2, 3.1, -6.9, 0xe0a01e, { fino: true }); d.caja('liso', x - 0.1, 0.3, -9, x + 0.1, 0.42, -5.4, 0x3a3f46); } for (const x of [9.2, 10.1, 11]) { b.cilindro('liso', x, 0, -12, 0.36, 0.36, 1.0, 12, r.de([0x2f6fd0, 0xc8302a, 0x2f8f4a])); b.choqueCilindro(x, -12, 0.38, 0, 1); }
  // Cancha de usos múltiples con malla, porterías-tablero y gradas
  o.marco(m.x0 + 42, B, m.z0 + 38, 0); const L = 13, A = 8;
  b.caja('banqueta', -L - 1, -0.1, -A - 1, L + 1, 0.03, A + 1, 0x4f8f78, { esc: 40, sin: 'b' }); b.quad('pintura', [-L, 0.035, A], [L, 0.035, A], [L, 0.035, -A], [-L, 0.035, -A], 0xb8593a);
  const bl = 0xf6f3ea, raya = (x0, z0, x1, z1) => b.quad('pintura', [x0, 0.045, z1], [x1, 0.045, z1], [x1, 0.045, z0], [x0, 0.045, z0], bl);
  for (const s of [-1, 1]) { raya(-L, s * A - 0.04, L, s * A + 0.04); raya(s * L - 0.04, -A, s * L + 0.04, A); raya(s * (L - 5), -2.4, s * (L - 5) + 0.08, 2.4); raya(Math.min(s * L, s * (L - 5)), -2.44, Math.max(s * L, s * (L - 5)), -2.36); raya(Math.min(s * L, s * (L - 5)), 2.36, Math.max(s * L, s * (L - 5)), 2.44); }
  raya(-0.04, -A, 0.04, A); for (let i = 0; i < 24; i++) { const p = (q, R) => [Math.cos((q / 24) * TAU) * R, 0.045, Math.sin((q / 24) * TAU) * R]; b.quad('pintura', p(i + 1, 1.8), p(i, 1.8), p(i, 1.88), p(i + 1, 1.88), bl); }
  for (const s of [-1, 1]) {
    b.cilindro('liso', s * (L + 0.6), 0, 0, 0.1, 0.09, 3.4, 8, 0x2f6fd0); b.choqueCilindro(s * (L + 0.6), 0, 0.12, 0, 3.4); b.barra('liso', [s * (L + 0.6), 3.2, 0], [s * (L - 0.55), 3.3, 0], 0.05, 0x2f6fd0); b.caja('liso', s * (L - 0.6), 2.75, -0.9, s * (L - 0.64), 3.85, 0.9, 0xffffff, { sin: '' }); d.geom('liso', new THREE.TorusGeometry(0.23, 0.018, 5, 16), 0xe2571f, { x: s * (L - 0.92), y: 3.02, rx: Math.PI / 2 });
    for (const z of [-1.5, 1.5]) { b.cilindro('liso', s * (L + 0.2), 0, z, 0.05, 0.05, 2.1, 6, bl); b.choqueCilindro(s * (L + 0.2), z, 0.06, 0, 2.1); } b.barra('liso', [s * (L + 0.2), 2.1, -1.55], [s * (L + 0.2), 2.1, 1.55], 0.05, bl, 6);
    // Malla ciclónica en las cabeceras
    for (let i = -4; i <= 4; i++) { b.cilindro('liso', s * (L + 2.2), 0, i * 2.2, 0.04, 0.04, 3.4, 5, 0x9aa0a4); } b.choque(s * (L + 2.2) - 0.05, 0, -8.8, s * (L + 2.2) + 0.05, 3.4, 8.8, true);
    for (let i = 0; i <= 44; i++) for (const q of [-1, 1]) { const z = -8.8 + i * 0.4, z1 = z + q * 3.4; const t = q > 0 ? Math.min(1, (8.8 - z) / 3.4) : Math.min(1, (z + 8.8) / 3.4); if (t > 0) d.barra('liso', [s * (L + 2.2), 0, z], [s * (L + 2.2), 3.4 * t, z + (z1 - z) * t], 0.008, 0xaab0b4, 3); }
  }
  for (let i = 0; i < 4; i++) b.solido('banqueta', -9, -0.1, A + 2.4 + i * 0.75, 9, 0.38 * (i + 1), A + 2.4 + (i + 1) * 0.75 + (3 - i) * 0.001, i % 2 ? 0xf0c65a : 0x4f9fc0, { esc: 2.6, fino: true, sin: 'b' }); o.huella(-L - 1, -A - 1, L + 1, A + 1, 'cancha');
}

/* ---------- Cerro ---------- */

/** Escalinata que sigue la pendiente: cada huella sube un peralte. */
export function escalinata(o, x0, x1, zAbajo, zArriba, matas = [-1, 1]) {
  const { b, d } = o; o.marco(0, 0, 0, 0); const P = 0.16, xc = (x0 + x1) / 2, H = [0xe8327c, 0xf6c21c, 0x1fb5b0, 0xf2701d, 0x2f6fd0, 0x3aa655]; let z = zAbajo, y = suelo(xc, zAbajo), n = 0;
  while (z > zArriba) {
    let q = z - 0.2; const meta = y + P; while (q > zArriba && Math.max(suelo(x0, q), suelo(x1, q)) < meta - 0.03) q -= 0.1; y = meta;
    b.solido('banqueta', x0, y - 1.2, q - 0.25, x1, y, z, 0xe9dfcc, { esc: 2.6, fino: true, sin: 'b' }); d.quad('pintura', [x0 + 0.1, y - 0.14, z + 0.004], [x1 - 0.1, y - 0.14, z + 0.004], [x1 - 0.1, y - 0.015, z + 0.004], [x0 + 0.1, y - 0.015, z + 0.004], H[n % 6]); z = q; n++;
  }
  // Pasamanos, lámparas y bugambilias a los lados
  for (let t = zAbajo - 2; t > zArriba + 2; t -= 3) for (const [x, s] of [[x0 - 0.12, -1], [x1 + 0.12, 1]]) { const h = suelo(x, t), h2 = suelo(x, t - 3); b.cilindro('liso', x, h - 0.2, t, 0.035, 0.035, 1.25, 6, 0x1f5a48, { tapa: false }); d.barra('liso', [x, h + 1.05, t], [x, h2 + 1.05, t - 3], 0.03, 0x1f5a48, 5); if (matas.includes(s) && Math.round(t) % 4 === 0) { o.pon('buganvilia', x + s * 1.1, suelo(x + s, t) - 0.1, t, t, 1.2); } }
  for (let t = zAbajo - 8; t > zArriba + 4; t -= 16) { o.pon('farola', x0 - 0.7, suelo(x0 - 0.7, t), t); b.choqueCilindro(x0 - 0.7, t, 0.16, suelo(x0, t), suelo(x0, t) + 3); }
}

/** Mirador con barandal, bancas y vista a toda la ciudad. */
export function mirador(o) {
  const { b } = o, xc = -38, z0 = -179, z1 = -169, W = 10; o.marco(0, 0, 0, 0); let y = 0; for (const x of [xc - W, xc, xc + W]) y = Math.max(y, terreno(x, z0)); y += 0.12; const base = terreno(xc, z1) - 2;
  b.solido('bloque', xc - W, base, z0, xc + W, y, z1, 0xe8dcc6, { esc: 1.6, sin: 'bt', fino: true }); b.quad('adoquin', [xc - W, y, z1], [xc + W, y, z1], [xc + W, y, z0], [xc - W, y, z0], 0xffffff, [0, 0, 5, 2.75]); b.caja('liso', xc - W - 0.1, y - 0.2, z1 - 0.3, xc + W + 0.1, y + 0.02, z1 + 0.12, 0xdcb283, { sin: 'b' });
  // Descanso que une la escalera con la plataforma
  b.solido('banqueta', xc + 4, y - 1.6, z0 - 2, xc + W + 0.25, y + 0.015, z0 + 0.1, 0xe9dfcc, { esc: 2.6, fino: true });
  o.marco(xc, y, z1 - 0.15, 0); barandal(o, -W, W, 0, 0, 0x1f5a48, 1.05); b.choque(-W, 0, -0.06, W, 1.05, 0.06, true); for (const x of [-6, 0, 6]) { o.pon('banca', x, 0, -2.2, 0); b.choque(x - 0.88, 0, -2.45, x + 0.88, 0.46, -1.95, true); } for (const x of [-9, 9]) { o.pon('farola', x, 0, -1.2); b.choqueCilindro(x, -1.2, 0.16, 0, 3); }
  o.pon('mezquite', 7.5, -0.1, -8, 1, 1.1); b.choqueCilindro(7.5, -8, 0.2, 0, 2);
  o.huella(-W, -9.8, W, 0, 'mirador');
}

/** El nombre de la ciudad escrito con piedra encalada en la ladera, y la antena de la cima. */
export function letraDelCerro(o) {
  const { b } = o; o.marco(0, 0, 0, 0); const g = new TextGeometry('NOPALERA', { font: fuente, size: 13, depth: 0.5, curveSegments: 4, bevelEnabled: false }); g.computeBoundingBox(); const bb = g.boundingBox, w = bb.max.x - bb.min.x, P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) - w / 2 + 34, z = -197 - P.getY(i), e = P.getZ(i); P.setXYZ(i, x, terreno(x, z) + 0.25 + e * 1.2, z); } g.computeVertexNormals(); b.geom('liso', g, 0xffffff);
  const x = -60, z = -226, y = terreno(x, z); for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { const f = (q) => 1.7 - q * 0.19, p = (q, s) => { const a = ((s + 0.5) / 4) * TAU; return [x + Math.cos(a) * f(q), y + q * 3, z + Math.sin(a) * f(q)]; }; const c = i % 2 ? 0xf3efe6 : 0xd23a2a; b.barra('liso', p(i, k), p(i + 1, k), 0.07, c, 4); b.barra('liso', p(i, k), p(i + 1, k + 1), 0.04, c, 4); b.barra('liso', p(i + 1, k), p(i + 1, k + 1), 0.04, c, 4); } b.choque(x - 1.5, y, z - 1.5, x + 1.5, y + 20, z + 1.5, true); b.cilindro('liso', x, y + 24, z, 0.08, 0.03, 3, 6, 0xd23a2a);
}

/* ---------- Calles vivas: postes, cables, señales, cerco ---------- */

export function mobiliarioUrbano(o, inst, col) {
  const cable = [], r = azar(55), postes = (pts, dir) => {
    pts.forEach(([x, z], i) => {
      const y = suelo(x, z); inst.poner('poste', x, y, z, dir === 'x' ? -Math.PI / 2 : 0); col.cilindro(x, z, 0.2, y - 1, y + 8);
      if (i % 3 === 1) inst.poner('transformador', x, y, z, dir === 'x' ? -Math.PI / 2 : 0);
      if (!i) return; const [u, w] = pts[i - 1], y2 = suelo(u, w);
      for (const s of [-0.9, 0, 0.9, 0.12]) { const h = s === 0.12 ? 6.6 : 8.18, ox = dir === 'z' ? s : 0, oz = dir === 'x' ? s : 0; let a = null; for (let k = 0; k <= 7; k++) { const t = k / 7, p = [u + (x - u) * t + ox, y2 + (y - y2) * t + h - Math.sin(t * Math.PI) * (s === 0.12 ? 0.8 : 0.5), w + (z - w) * t + oz]; if (a) cable.push(...a, ...p); a = p; } }
    });
  };
  // Los postes van en un solo lado de cada calle, fuera de los cruces y de los portales
  for (const c of CALLES_X) { const x = c.x + c.ancho / 2 + 0.55; for (const [a, b] of [[-142, -84], [-67, -8.5], [8.5, 67], [83, 142]]) postes(Array.from({ length: 4 }, (_, i) => [c.x === 150 ? c.x - c.ancho / 2 - 0.55 : x, a + ((b - a) * i) / 3]), 'z'); }
  for (const c of CALLES_Z) { if (c.z === 0 || c.z === 75) continue; const z = c.z === -150 ? c.z + c.ancho / 2 + 0.55 : c.z - c.ancho / 2 - 0.55; postes(Array.from({ length: 10 }, (_, i) => [-142 + (284 * i) / 9, z]).filter(([x]) => !CALLES_X.some((q) => Math.abs(q.x - x) < q.ancho / 2 + 1) && Math.abs(x + 38) > 5), 'x'); }
  // Señal de alto y placas con el nombre de las calles en cada esquina
  CALLES_X.forEach((cx, i) => CALLES_Z.forEach((cz, j) => {
    if (i < 4 && j > 0) { const x = cx.x + cx.ancho / 2 + 1.0, z = cz.z - cz.ancho / 2 - 1.0, y = suelo(x, z); inst.poner('calle' + (5 + j), x, y, z, 0); inst.poner('calle' + i, x + 0.01, y + 0.27, z, Math.PI / 2); col.cilindro(x, z, 0.06, y, y + 2.6); }
    if (i > 0 && j > 0 && !haySemaforo('A', i, j)) { const x = cx.x - cx.ancho / 2 - 0.7, z = cz.z - cz.ancho / 2 - 3.4, y = suelo(x, z); inst.poner('alto', x, y, z, Math.PI); col.cilindro(x, z, 0.06, y, y + 2.6); }
  }));
  // Palmas del camellón y árboles de banqueta
  for (const [a, b] of [[15, 28], [36, 60], [89, 108], [116, 135]]) for (let z = a; z <= b; z += 6.2) { inst.poner('palma', 0, 0.12, z, r() * 6, r.entre(0.95, 1.2)); col.cilindro(0, z, 0.25, 0, 7); if (z + 3 < b) { inst.poner(r.prob(0.5) ? 'agave' : 'nopal', r.entre(-0.2, 0.2), 0.17, z + 3, r() * 6, 0.75); } }
  for (const c of CALLES_X) for (let z = -138; z < 140; z += r.entre(9, 15)) { if (CALLES_Z.some((q) => Math.abs(q.z - z) < 10) || c.x === 150) continue; const x = c.x - c.ancho / 2 - 0.9; if (c.x === -150 || (z > 0 && z < 75 && c.x === 75) || (c.x === 0 && z > 0)) continue; const y = suelo(x, z); inst.poner(r.prob(0.45) ? 'naranjo' : 'mezquite', x, y - 0.05, z, r() * 6, r.entre(0.85, 1.1)); col.cilindro(x, z, 0.17, y - 1, y + 2.2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cable, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2624, transparent: true, opacity: 0.75 })); m.name = 'cables';
  void o; return m;
}

/** Desierto y campo: sahuaros, nopales, matorral; cerco de púas en el límite del mapa. */
export function afueras(o, inst, col) {
  const r = azar(56), { b, d } = o; o.marco(0, 0, 0, 0); let n = 0; const Q = LIMITES;
  while (n < 900) {
    const x = r.entre(Q.x0 - 14, Q.x1 + 14), z = r.entre(Q.z0 - 14, Q.z1 + 14); if (ciudadEn(x, z, 9) || viaEn(x, z, 5) || PARCELAS.some((p) => x > p.x0 - 3 && x < p.x1 + 3 && z > p.z0 - 3 && z < p.z1 + 3)) continue; n++;
    if (z < -LADO && x > -56 && x < -18 && z > -186) continue; if (z < -180 && z > -214 && x > -24 && x < 92) continue; if (x < -190 && Math.abs(z) < 26) continue; if (z > 200 && z < 266 && Math.abs(x) < 14) continue;
    const y = terreno(x, z) - 0.08, q = r() * (z > 266 ? 1.5 : 1), g = r() * TAU;
    if (q < 0.16) { const s = r.entre(0.6, 1.15); inst.poner('sahuaro', x, y, z, g, s); col.cilindro(x, z, 0.35 * s, y, y + 6 * s); }
    else if (q < 0.27 || q > 1.36) { inst.poner('mezquite', x, y, z, g, r.entre(0.7, 1.15)); col.cilindro(x, z, 0.2, y, y + 2); }
    else if (q < 0.42) inst.poner('nopal', x, y, z, g, r.entre(0.8, 1.5)); else if (q < 0.52) inst.poner('agave', x, y, z, g, r.entre(0.8, 1.4));
    else if (q < 0.64) inst.poner('piedra', x, y, z, g, r.entre(0.7, 2.2)); else inst.poner('matorral', x, y, z, g, r.entre(0.7, 1.6));
  }
  const m = 1.4, pal = (x, z) => { const y = terreno(x, z); b.caja('liso', x - 0.06, y - 0.3, z - 0.06, x + 0.06, y + 1.45, z + 0.06, 0x7a5a40); return y; };
  const cerco = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), k = Math.round(L / 6); for (let i = 0; i < k; i++) { const p = (t) => [ax + ((bx - ax) * t) / k, az + ((bz - az) * t) / k], [x, z] = p(i), [x2, z2] = p(i + 1), y = pal(x, z), y2 = terreno(x2, z2); for (const h of [0.45, 0.85, 1.25]) d.barra('liso', [x, y + h, z], [x2, y2 + h, z2], 0.012, 0x8a8580, 3); } };
  cerco(Q.x0 - m, Q.z0 - m, Q.x1 + m, Q.z0 - m); cerco(Q.x1 + m, Q.z0 - m, Q.x1 + m, Q.z1 + m); cerco(Q.x1 + m, Q.z1 + m, Q.x0 - m, Q.z1 + m); cerco(Q.x0 - m, Q.z1 + m, Q.x0 - m, 205);
}

/** Cruce fronterizo ficticio, cerrado: techumbre, casetas, plumas y el muro que sube por las lomas. */
export function garita(o, inst) {
  const { b, d } = o; for (let z = LIMITES.z0 - 2; z < 204; z += 5) { if (Math.abs(z) < 8) continue; inst.poner('bolardo', LIMITES.x0 - 1.6, terreno(LIMITES.x0 - 1.6, z), z, Math.PI / 2); }
  o.marco(-212, 0, 0, 1); const az = 0x2f5d8c, cl = 0xf0eee6; b.caja('banqueta', -10, -0.4, -21, 10, 0.03, 15, 0xd6d0c4, { esc: 3.4, sin: 'b' });
  b.caja('liso', -11, 5.4, -5, 11, 6.3, 5, cl, { sin: '' }); b.caja('liso', -11.05, 5.7, -5.05, 11.05, 6.05, 5.05, az, { sin: 'tb' }); b.choque(-11, 5.4, -5, 11, 6.3, 5); letrero(o, 25, 0, 5.35, 7, 5.06, 1.15);
  for (const x of [-9, -3, 3, 9]) { b.solido('liso', x - 0.75, 0, -6, x + 0.75, 0.2, 6, 0xe9b53a, { fino: true, sin: 'b' }); for (const z of [-3.6, 3.6]) { b.cilindro('liso', x, 0.2, z, 0.18, 0.18, 5.2, 10, cl, { tapa: false }); b.choqueCilindro(x, z, 0.2, 0, 5.4); } }
  for (const x of [-3, 3]) { b.solido('liso', x - 0.62, 0.2, -1.5, x + 0.62, 2.7, 1.5, cl, { sin: 'b' }); for (const g of [0, 1, 2, 3]) o.en(x, 0.2, 0, g, () => ventana(o, 0, 1, g % 2 ? 2.2 : 0.8, 1, g % 2 ? 0.62 : 1.5, { marco: az })); }
  for (const x of [-6, 0, 6]) { for (let i = 0; i < 8; i++) b.caja('liso', x - 2.1 + i * 0.53, 0.95, -4.05, x - 1.57 + i * 0.53, 1.07, -3.95, i % 2 ? 0xc8302a : 0xf6f3ea, { sin: '' }); b.choque(x - 2.1, 0.4, -4.1, x + 2.2, 1.1, -3.9, true); }
  // Portón cerrado sobre la carretera
  for (const s of [-1, 1]) { b.solido('liso', s * 0.1, 0, -23.2, s * 7.6, 4.6, -22.9, 0x6b4030, { sin: 'b' }); for (let i = 0; i < 9; i++) d.caja('liso', s * (0.5 + i * 0.8), 0.1, -22.9, s * (0.62 + i * 0.8), 4.5, -22.84, 0x4a2c20, { sin: 'n' }); } for (const x of [-7.8, 7.8]) b.solido('estuco', x - 0.5, 0, -23.6, x + 0.5, 5.8, -22.5, cl, { sin: 'b' });
  for (const x of [-6, -2, 2, 6]) { inst.poner('cono', ...o.b.mundo(x, 0.03, 10)); }
}

/** Mobiliario de Villa Pitahaya: luminarias en los bulevares, árboles, placas y altos. */
export function mobiliarioB(inst, col) {
  const c = CIUDADES[1], r = azar(57), libreX = (x) => !c.X.some((q) => Math.abs(q.x - x) < q.ancho / 2 + 9), libreZ = (z) => !c.Z.some((q) => Math.abs(q.z - z) < q.ancho / 2 + 9);
  for (let z = 498; z < 792; z += 25) if (libreZ(z)) { inst.poner('luminaria', 0, 0.15, z); col.cilindro(0, z, 0.2, 0, 8); } for (let z = 505; z < 790; z += 8.3) if (libreZ(z)) { inst.poner(r.prob(0.8) ? 'palma' : 'agave', 0, 0.12, z + 2, r() * 6, r.entre(0.9, 1.2)); col.cilindro(0, z + 2, 0.25, 0, 7); }
  for (let x = -160; x < 160; x += 28) if (libreX(x)) for (const s of [-1, 1]) { inst.poner('luminaria', x, 0.15, 640 + s * 8.6, Math.PI / 2); col.cilindro(x, 640 + s * 8.6, 0.2, 0, 8); }
  for (const k of c.X) if (k.x) for (let z = 492; z < 790; z += r.entre(12, 19)) if (libreZ(z)) for (const s of [-1, 1]) { if ((k.x === -168 && s < 0) || (k.x === 168 && s > 0) || r.prob(0.35)) continue; const x = k.x + s * (k.ancho / 2 + 0.9); inst.poner(r.de(['naranjo', 'mezquite', 'mezquite', 'palma']), x, 0.12, z, r() * 6, r.entre(0.8, 1.05)); col.cilindro(x, z, 0.17, 0, 2.2); }
  c.X.forEach((cx, i) => c.Z.forEach((cz, j) => { if (i < 4 && j > 0) { const x = cx.x + cx.ancho / 2 + 1, z = cz.z - cz.ancho / 2 - 1; inst.poner('calle' + (15 + j), x, 0.16, z, 0); inst.poner('calle' + (10 + i), x + 0.01, 0.43, z, Math.PI / 2); col.cilindro(x, z, 0.06, 0, 2.6); } if (i > 0 && j > 0 && !haySemaforo('B', i, j)) { const x = cx.x - cx.ancho / 2 - 0.7, z = cz.z - cz.ancho / 2 - 3.4; inst.poner('alto', x, 0.16, z, Math.PI); col.cilindro(x, z, 0.06, 0, 2.6); } }));
}
/** Anuncio pintado sobre un muro ciego. */
export function bardaPintada(o, k, w, h, col) { const { b } = o; b.solido('bloque', -w / 2, -0.6, -0.2, w / 2, h, 0, col, { esc: 1.6, sin: 'b' }); b.quad(ATLAS[k], [-w / 2 + 0.3, 0.35, 0.02], [w / 2 - 0.3, 0.35, 0.02], [w / 2 - 0.3, h - 0.25, 0.02], [-w / 2 + 0.3, h - 0.25, 0.02], 0xffffff, LETREROS[k]); }
