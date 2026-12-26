/** Pavimento, banquetas, guarniciones, pintura vial, camellón, topes y terreno de las afueras. */
import { ALTO_BANQUETA, ANCHO_BANQUETA, RADIO_ESQUINA, LIMITES, TOPES, VIAS, PUENTE, cauce, terreno, viaEn } from './trazo.js';
import { mezclaColor, tono } from './constructor.js';
import { azar, suave, lim } from '../util.js';

/** Puntos entre a y b con separación máxima "paso". */
function tramos(a, b, paso) { const n = Math.max(1, Math.ceil((b - a) / paso)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); }

/** Superficie que sigue el relieve, con normales suaves. */
export function superficie(c, k, xs, zs, alt, col, esc) {
  const l = c.capa(k), b = l.p.length / 3, e = 0.5, nx = xs.length;
  for (const z of zs) for (const x of xs) {
    const h = alt(x, z), dx = (alt(x + e, z) - alt(x - e, z)) / (2 * e), dz = (alt(x, z + e) - alt(x, z - e)) / (2 * e), m = 1 / Math.hypot(dx, 1, dz);
    c.vertice(l, x, h, z, -dx * m, m, -dz * m, x / esc, -z / esc, typeof col === 'function' ? col(x, z, h) : col);
  }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = b + j * nx + i; l.i.push(a, a + nx, a + nx + 1, a, a + nx + 1, a + 1); }
}
const pasoEn = (z0) => (z0 < 0 ? 2.5 : 12);
const BLANCO = [1, 1, 1];

/** Contorno de una manzana con esquinas redondeadas: [x, z, distancia a la esquina]. */
function contorno(m, paso) {
  const r = RADIO_ESQUINA, p = [], S = 5;
  const lado = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / paso); for (let i = 0; i < n; i++) { const t = i / n; p.push([ax + (bx - ax) * t, az + (bz - az) * t, Math.min(t, 1 - t) * L]); } };
  const arco = (cx, cz, a0) => { for (let i = 0; i < S; i++) { const a = a0 + (i / S) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0]); } };
  lado(m.x0 + r, m.z0, m.x1 - r, m.z0); arco(m.x1 - r, m.z0 + r, -Math.PI / 2);
  lado(m.x1, m.z0 + r, m.x1, m.z1 - r); arco(m.x1 - r, m.z1 - r, 0);
  lado(m.x1 - r, m.z1, m.x0 + r, m.z1); arco(m.x0 + r, m.z1 - r, Math.PI / 2);
  lado(m.x0, m.z1 - r, m.x0, m.z0 + r); arco(m.x0 + r, m.z0 + r, Math.PI);
  return p;
}

/** Banqueta, guarnición e interior de una manzana. piso = [material, color, escala] */
export function construirManzana(c, m, piso) {
  c.marco(0, 0, 0, 0);
  const paso = m.z0 < 0 ? 2.5 : 6, p = contorno(m, paso), n = p.length, w = ANCHO_BANQUETA;
  const dentro = (q) => [lim(q[0], m.x0 + w, m.x1 - w), lim(q[1], m.z0 + w, m.z1 - w)];
  const y = (x, z) => terreno(x, z) + ALTO_BANQUETA, l = c.capa('banqueta');
  const gris = tono(0xe6e0d4, 0.98), am = 0xf0b820, cg = 0xd9d3c8;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], ai = dentro(a), bi = dentro(b);
    const v = [[...ai], [...bi], [b[0], b[1]], [a[0], a[1]]].map(([x, z]) => c.vertice(l, x, y(x, z), z, 0, 1, 0, x / 2.6, -z / 2.6, gris));
    l.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
    // Guarnición: amarilla cerca de las esquinas (no estacionarse)
    const col = Math.min(a[2], b[2]) < 7 ? am : cg;
    const ya = terreno(a[0], a[1]), yb = terreno(b[0], b[1]), q = ALTO_BANQUETA;
    c.quad('liso', [b[0], yb - 0.15, b[1]], [a[0], ya - 0.15, a[1]], [a[0], ya + q, a[1]], [b[0], yb + q, b[1]], tono(col, 0.75), undefined, col);
    // Filo superior de la guarnición
    const nx = (q2) => [q2[0] + (dentro(q2)[0] - q2[0]) * 0.07, q2[1] + (dentro(q2)[1] - q2[1]) * 0.07], af = nx(a), bf = nx(b);
    c.quad('pintura', [af[0], y(...af) + 0.006, af[1]], [bf[0], y(...bf) + 0.006, bf[1]], [b[0], yb + q + 0.006, b[1]], [a[0], ya + q + 0.006, a[1]], col);
  }
  const s = 0.4, [k, col, esc] = piso;
  superficie(c, k, tramos(m.x0 + w - s, m.x1 - w + s, m.z0 < 0 ? 5 : 12), tramos(m.z0 + w - s, m.z1 - w + s, m.z0 < 0 ? 3 : 12), (x, z) => y(x, z) - 0.02, col, esc);
}

/** Asfalto que rodea a la manzana m: calle al oeste, calle al norte y cruces. */
export function construirCalle(c, m) {
  const i = m.col, j = m.fila;
  c.marco(0, 0, 0, 0);
  const X = m.ciudad.X, Z = m.ciudad.Z, asf = tono(0xffffff, 0.92);
  const bx = (n) => [X[n].x - X[n].ancho / 2, X[n].x + X[n].ancho / 2], bz = (n) => [Z[n].z - Z[n].ancho / 2, Z[n].z + Z[n].ancho / 2];
  const sup = (x0, x1, z0, z1) => superficie(c, 'asfalto', tramos(x0, x1, z0 < 0 ? 5 : 12), tramos(z0, z1, pasoEn(z0)), terreno, asf, 9);
  const cruces = [[i, j]], porX = [[i, j]], porZ = [[i, j]];
  if (i === 3) { cruces.push([4, j]); porX.push([4, j]); }
  if (j === 3) { cruces.push([i, 4]); porZ.push([i, 4]); }
  if (i === 3 && j === 3) cruces.push([4, 4]);
  for (const [a, b] of cruces) { sup(...bx(a), ...bz(b)); pintarCruce(c, X, Z, a, b, m.ciudad.id); }
  // Calle norte-sur al oeste de la manzana; se mete bajo la guarnición para tapar huecos.
  for (const [a, b] of porX) { sup(bx(a)[0], bx(a)[1], bz(b)[1], bz(b + 1)[0]); lineas(c, 'x', X[a], bz(b)[1], bz(b + 1)[0]); }
  for (const [a, b] of porZ) { sup(bx(a)[1], bx(a + 1)[0], bz(b)[0], bz(b)[1]); lineas(c, 'z', Z[b], bx(a)[1], bx(a + 1)[0]); }
  // Rincones entre la esquina redondeada y el cruce
  const r = RADIO_ESQUINA, l = c.capa('asfalto');
  for (const [cx, cz, sx, sz] of [[m.x0, m.z0, 1, 1], [m.x1, m.z0, -1, 1], [m.x1, m.z1, -1, -1], [m.x0, m.z1, 1, -1]]) {
    const v = (x, z) => c.vertice(l, x, terreno(x, z), z, 0, 1, 0, x / 9, -z / 9, asf), o = v(cx, cz);
    for (let k = 0; k < 6; k++) {
      const pt = (t) => { const a = t * Math.PI / 2; return [cx + sx * (r + 0.05 - Math.cos(a) * r), cz + sz * (r + 0.05 - Math.sin(a) * r)]; };
      const p = v(...pt(k / 6)), q = v(...pt((k + 1) / 6)); if (sx * sz > 0) l.i.push(o, p, q); else l.i.push(o, q, p);
    }
  }
}

function franja(c, x0, z0, x1, z1, col) {
  const y = (x, z) => terreno(x, z) + 0.015;
  c.quad('pintura', [x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0], col);
}
const PINT = mezclaColor(0xf4f1e8, 0x8a8682, 0.18), AMAR = mezclaColor(0xf2b61c, 0x8a8682, 0.15);

function lineas(c, eje, calle, a, b) {
  const q = eje === 'x' ? calle.x : calle.z, f = (u0, v0, u1, v1, col) => (eje === 'x' ? franja(c, u0, v0, u1, v1, col) : franja(c, v0, u0, v1, u1, col));
  if (calle.ancho >= 14) {
    const k4 = calle.ancho === 14 ? 4 : calle.ancho === 16 ? 4.5 : 5;
    if (a < 0) for (let t = a + 5; t < b - 5; t += 2.5) { f(q - 0.22, t, q - 0.1, t + 2.5, AMAR); f(q + 0.1, t, q + 0.22, t + 2.5, AMAR); }
    for (const s of [-1, 1]) for (let t = a + 6; t < b - 8; t += 6) f(q + s * k4 - 0.06, t, q + s * k4 + 0.06, t + 2.4, PINT);
  } else for (let t = a + 5.5; t < b - 7; t += 5) f(q - 0.07, t, q + 0.07, t + 2.4, AMAR);
  const r = azar(Math.round(q * 7 + a * 3 + 900)); // Alcantarillas
  for (let k = 0; k < 2; k++) { const t = r.entre(a + 8, b - 8), u = q + r.entre(-2, 2), p = eje === 'x' ? [u, t] : [t, u]; c.cilindro('pintura', p[0], terreno(...p) + 0.004, p[1], 0.36, 0.34, 0.012, 12, 0x5a5654, { colT: 0x6b6764 }); }
}

function pintarCruce(c, X, Z, a, b, id) {
  const x = X[a], z = Z[b], hx = x.ancho / 2, hz = z.ancho / 2;
  if (b === 0 && id === 'A') return; // En la calle más alta no hay cruces pintados
  const patas = [[0, -1, b > 0 || (a === 2 && id === 'B')], [0, 1, b < 4 || (a === 2 && id === 'A')], [-1, 0, a > 0], [1, 0, a < 4]];
  for (const [sx, sz, hay] of patas) {
    if (!hay) continue;
    if (sx === 0) { const z0 = z.z + sz * (hz + 1), z1 = z.z + sz * (hz + 3.8); for (let u = x.x - hx + 0.7; u < x.x + hx - 0.6; u += 1) franja(c, u, Math.min(z0, z1), u + 0.5, Math.max(z0, z1), PINT); }
    else { const x0 = x.x + sx * (hx + 1), x1 = x.x + sx * (hx + 3.8); for (let u = z.z - hz + 0.7; u < z.z + hz - 0.6; u += 1) franja(c, Math.min(x0, x1), u, Math.max(x0, x1), u + 0.5, PINT); }
  }
}

/** Topes con franjas amarillas y camellón con guarnición en la avenida. */
export function construirExtras(c) {
  c.marco(0, 0, 0, 0);
  for (const t of TOPES) {
    const n = Math.round(t.ancho / 0.7), w = t.ancho / n;
    for (let i = 0; i < n; i++) for (let s = 0; s < 6; s++) {
      const u0 = -t.ancho / 2 + i * w, u1 = u0 + w, a0 = -0.55 + (s * 1.1) / 6, a1 = a0 + 1.1 / 6, h = (a) => 0.09 * Math.cos((a / 0.55) * Math.PI / 2) + 0.012, col = i % 2 ? 0xf0b41a : 0x35322f;
      if (t.eje === 'x') c.quad('pintura', [t.x + u0, h(a1), t.z + a1], [t.x + u1, h(a1), t.z + a1], [t.x + u1, h(a0), t.z + a0], [t.x + u0, h(a0), t.z + a0], col);
      else c.quad('pintura', [t.x + a0, h(a0), t.z + u1], [t.x + a1, h(a1), t.z + u1], [t.x + a1, h(a1), t.z + u0], [t.x + a0, h(a0), t.z + u0], col);
    }
  }
  for (const [z0, z1] of CAMELLONES) {
    c.solido('liso', -0.9, -0.1, z0, 0.9, 0.17, z1, 0xe9e3d6, { sin: 'bt', fino: true });
    c.caja('tierra', -0.72, 0, z0 + 0.18, 0.72, 0.19, z1 - 0.18, 0xb98f62, { sin: 'nseob', esc: 6 });
    for (const [a0, b0, a1, b1] of [[-0.9, z0, -0.72, z1], [0.72, z0, 0.9, z1], [-0.72, z0, 0.72, z0 + 0.18], [-0.72, z1 - 0.18, 0.72, z1]]) c.quad('pintura', [a0, 0.174, b1], [a1, 0.174, b1], [a1, 0.174, b0], [a0, 0.174, b0], 0xf0b820);
  }
}

/** Tramos del camellón central en las dos avenidas (dejan libre cada cruce y cada tope). */
export const CAMELLONES = [[13, 30], [34, 62], [87, 110], [114, 137], [492, 548], [572, 624], [656, 708], [732, 788]];

/** Terreno natural alrededor de las ciudades, en piezas para no dibujar lo que queda atrás. */
export function construirTerreno(c, x0, x1, z0, z1, paso) {
  c.marco(0, 0, 0, 0);
  const col = (x, z, h) => {
    const r = Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.09 + x * 0.03) * 0.5 + 0.5, pend = Math.abs(terreno(x + 1, z) - h) + Math.abs(terreno(x, z + 1) - h);
    let k = mezclaColor(mezclaColor(0xe8bd86, 0xcb9b68, r), 0xb87a55, suave(0.28, 0.6, pend) * 0.8); const valle = suave(262, 300, z); if (valle > 0) k = mezclaColor(k, mezclaColor(0xb99a66, 0x9a9a58, r), valle * (1 - suave(0.1, 0.4, pend)));
    const d = Math.abs(z - cauce(x)); if (d < 22 && z > 180) k = mezclaColor(0xf0ddb8, k, suave(8, 20, d)); return k;
  };
  superficie(c, 'tierra', tramos(x0, x1, paso), tramos(z0, z1, paso), (x, z) => terreno(x, z) - 0.05, col, 11);
}
/** Carreteras y caminos fuera de las ciudades, con el puente sobre el Río Seco. */
export function construirCarreteras(c) {
  c.marco(0, 0, 0, 0);
  for (const v of VIAS) {
    const w = v.ancho / 2, X = v.eje === 'x', y = v.id === 'sur' ? (x, z) => (z > PUENTE.z0 && z < PUENTE.z1 ? PUENTE.y : Math.max(terreno(x, z), z < 262 && z > 200 ? PUENTE.y : -9) + 0.02) : (x, z) => terreno(x, z) + 0.02;
    const lat = [v.c - w, v.c, v.c + w], lar = tramos(v.a, v.b, v.pavimento ? 9 : 5), col = v.pavimento ? BLANCO : (x, z) => { const t = Math.abs((X ? x : z) - v.c); return t < 0.6 ? tono(0xc9a273, 0.95) : tono(0xc9a273, 1.12); }; superficie(c, v.pavimento ? 'asfalto' : 'tierra', X ? lat : lar, X ? lar : lat, y, col, v.pavimento ? 9 : 6);
    if (!v.pavimento) continue; const f = (a0, b0, a1, b1, k) => { const q = X ? [a0, b0, a1, b1] : [b0, a0, b1, a1], h = (x, z) => y(x, z) + 0.014; c.quad('pintura', [q[0], h(q[0], q[3]), q[3]], [q[2], h(q[2], q[3]), q[3]], [q[2], h(q[2], q[1]), q[1]], [q[0], h(q[0], q[1]), q[1]], k); };
    for (let t = v.a + 2; t < v.b - 3; t += 7) { if (v.ancho === 14) { f(-0.2, t, -0.08, t + 7, AMAR); f(0.08, t, 0.2, t + 7, AMAR); for (const s of [-3.7, 3.7]) f(s - 0.06, t, s + 0.06, t + 3, PINT); } else f(v.c - 0.08, t, v.c + 0.08, t + 3, AMAR); }
    for (let t = v.a; t < v.b - 4; t += 10) for (const s of [-1, 1]) f(v.c + s * (w - 0.35) - 0.07, t, v.c + s * (w - 0.35) + 0.07, t + 10, PINT);
  }
}
void LIMITES; void viaEn;
