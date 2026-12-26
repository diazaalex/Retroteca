/**
 * Personaje original: un solo SkinnedMesh con esqueleto de 17 huesos, hecho por código.
 * Los brazos y piernas son tubos continuos con pesos suaves en codos y rodillas.
 * Mide 1.77 m, mira hacia +Z y su origen está entre los pies.
 */
import * as THREE from 'three';
import { color, mezclaColor, tono } from '../world/constructor.js';
import { TAU, lim, suave } from '../util.js';

export const MEDIDAS = { cadera: 0.93, muslo: 0.43, pantorrilla: 0.415, tobillo: 0.085, xPierna: 0.092 };
const HUESOS = [ // nombre, padre, posición absoluta en reposo
  ['cadera', null, 0, 0.95, 0], ['espalda', 'cadera', 0, 1.07, 0], ['pecho', 'espalda', 0, 1.24, 0], ['cuello', 'pecho', 0, 1.47, 0], ['cabeza', 'cuello', 0, 1.55, 0.01],
  ...['I', 'D'].flatMap((l) => { const s = l === 'I' ? 1 : -1; return [
    ['brazo' + l, 'pecho', s * 0.195, 1.41, 0], ['antebrazo' + l, 'brazo' + l, s * 0.205, 1.135, 0], ['mano' + l, 'antebrazo' + l, s * 0.21, 0.885, 0],
    ['muslo' + l, 'cadera', s * 0.092, 0.93, 0], ['pantorrilla' + l, 'muslo' + l, s * 0.092, 0.5, 0], ['pie' + l, 'pantorrilla' + l, s * 0.092, 0.085, 0]]; }),
];
const IDX = Object.fromEntries(HUESOS.map((h, i) => [h[0], i]));

/** Aspecto del protagonista. Los peatones usan variantes de esta misma ficha. */
export const ASPECTO = { piel: 0xb87a52, pelo: 0x1d1512, camisa: 0x1f6f78, cuadros: 0xe9d9b0, playera: 0xf2ede2, pantalon: 0x2f4466, bota: 0x7a4a2a, gorra: 0xb5342a, tocado: 'gorra', abierta: true, falda: false, melena: false, bigote: true, q: 1 };
const SUELA = 0x2a1d16;

class Malla {
  constructor(q = 1) { this.q = q; this.p = []; this.n = []; this.c = []; this.si = []; this.sw = []; this.i = []; }
  v(x, y, z, nx, ny, nz, c, w) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); const e = Object.entries(w).slice(0, 4), T = e.reduce((a, q) => a + q[1], 0) || 1; for (let k = 0; k < 4; k++) { this.si.push(e[k] ? IDX[e[k][0]] : 0); this.sw.push(e[k] ? e[k][1] / T : 0); } return this.p.length / 3 - 1; }
  /** Tubo vertical por anillos elípticos: [y, rx, rz, cx, cz, color, exponente]. */
  tubo(an, seg0, pesos, { desde = 0, hasta = TAU, tapaA = false, tapaB = false, col = null } = {}) {
    const seg = Math.max(6, Math.round(seg0 * this.q)), N = an.length, base = this.p.length / 3, sup = (t, e) => Math.sign(t) * Math.abs(t) ** (2 / e);
    const P = an.map(([y, rx, rz, cx = 0, cz = 0, , e = 2]) => Array.from({ length: seg + 1 }, (_, k) => { const a = desde + (k / seg) * (hasta - desde); return [cx + sup(Math.sin(a), e) * rx, y, cz + sup(Math.cos(a), e) * rz]; }));
    for (let j = 0; j < N; j++) for (let k = 0; k <= seg; k++) {
      const [x, y, z] = P[j][k], cer = hasta - desde > TAU - 0.01, ka = k === 0 ? (cer ? seg - 1 : 0) : k - 1, kb = k === seg ? (cer ? 1 : seg) : k + 1;
      const t = [0, 1, 2].map((q) => P[j][kb][q] - P[j][ka][q]), s = [0, 1, 2].map((q) => P[Math.min(N - 1, j + 1)][k][q] - P[Math.max(0, j - 1)][k][q]);
      let nx = t[1] * s[2] - t[2] * s[1], ny = t[2] * s[0] - t[0] * s[2], nz = t[0] * s[1] - t[1] * s[0]; const up = an[N - 1][0] > an[0][0] ? 1 : -1, m = up / (Math.hypot(nx, ny, nz) || 1);
      this.v(x, y, z, nx * m, ny * m, nz * m, col ? color(col(x, y, z, k / seg, j / (N - 1), an[j][5])) : color(an[j][5]), pesos(x, y, z));
    }
    const up = an[N - 1][0] > an[0][0];
    for (let j = 0; j < N - 1; j++) for (let k = 0; k < seg; k++) { const a = base + j * (seg + 1) + k, b = a + seg + 1; if (up) this.i.push(a, a + 1, b + 1, a, b + 1, b); else this.i.push(a, b + 1, a + 1, a, b, b + 1); }
    for (const [si, j, d] of [[tapaA, 0, up ? -1 : 1], [tapaB, N - 1, up ? 1 : -1]]) if (si) { const [y, , , cx = 0, cz = 0, c] = an[j], o = this.v(cx, y, cz, 0, d, 0, color(c), pesos(cx, y, cz)), r = []; for (let k = 0; k <= seg; k++) r.push(this.v(...P[j][k], 0, d, 0, color(c), pesos(...P[j][k]))); for (let k = 0; k < seg; k++) d > 0 ? this.i.push(o, r[k], r[k + 1]) : this.i.push(o, r[k + 1], r[k]); }
  }
  geom(g, c, w, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) {
    const e = typeof s === 'number' ? [s, s, s] : s; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...e)));
    const P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, k = color(c); for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), typeof c === 'function' ? color(c(P.getX(i), P.getY(i), P.getZ(i))) : k, w); if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i);
  }
}

function construirMalla(op) {
  const { piel: PIEL, pelo: PELO, camisa: CAMISA, cuadros: CAMISA2, playera: PLAYERA, pantalon: MEZCLILLA, bota: BOTA, gorra: GORRA, q: CAL } = op, PIEL2 = tono(PIEL, 0.78), PIERNA = op.falda ? PIEL : MEZCLILLA;
  const M = new Malla(CAL), esf = (a = 12, b = 9) => new THREE.SphereGeometry(1, Math.max(5, Math.round(a * CAL)), Math.max(4, Math.round(b * CAL)));
  /* Torso: playera clara y encima camisa a cuadros abierta */
  const pTorso = (x, y) => { const a = suave(0.98, 1.1, y), b = suave(1.14, 1.3, y); return { cadera: 1 - a, espalda: a * (1 - b), pecho: b }; };
  const torso = [[0.9, 0.158, 0.112, 0, -0.004, PLAYERA, 2.3], [0.98, 0.152, 0.106, 0, 0, PLAYERA, 2.3], [1.08, 0.146, 0.1, 0, 0.004, PLAYERA, 2.3], [1.18, 0.158, 0.108, 0, 0.004, PLAYERA, 2.4], [1.28, 0.176, 0.117, 0, 0.004, PLAYERA, 2.5], [1.36, 0.182, 0.114, 0, -0.002, PLAYERA, 2.5], [1.42, 0.165, 0.1, 0, -0.01, PLAYERA, 2.3], [1.465, 0.108, 0.078, 0, -0.012, PLAYERA, 2], [1.485, 0.07, 0.066, 0, -0.008, PLAYERA, 2]];
  M.tubo(torso, 20, pTorso);
  const cuadros = (x, y, z, u) => { if (!CAMISA2) return CAMISA; const a = Math.floor(u * 26) % 4 === 0, b = Math.floor(y * 30) % 4 === 0; return a && b ? 0xf4e8c6 : a || b ? mezclaColor(CAMISA, CAMISA2, 0.42) : CAMISA; };
  const cam = []; for (let k = 0; k < torso.length * 3 - 2; k++) { const i = Math.floor(k / 3), t = (k % 3) / 3, a = torso[i], b = torso[Math.min(torso.length - 1, i + 1)]; const q = [0, 1, 2, 3, 4].map((n) => a[n] + (b[n] - a[n]) * t); if (q[0] > 1.475) break; cam.push([q[0] - (k === 0 ? 0.05 : 0), q[1] + 0.016 + (q[0] < 1 ? 0.012 : 0), q[2] + 0.016 + (q[0] < 1 ? 0.012 : 0), q[3], q[4], CAMISA, 2.4]); }
  M.tubo(cam, 44, pTorso, op.abierta ? { desde: 0.42, hasta: TAU - 0.42, col: cuadros } : { col: cuadros });
  M.tubo([[1.45, 0.125, 0.094, 0, -0.016, CAMISA], [1.505, 0.096, 0.088, 0, -0.02, tono(CAMISA, 0.85)], [1.5, 0.082, 0.076, 0, -0.018, tono(CAMISA, 0.7)]], 18, () => ({ pecho: 1 }), { desde: 0.6, hasta: TAU - 0.6 });
  /* Cadera, cinturón */
  M.tubo([[0.8, 0.15, 0.112, 0, -0.006, MEZCLILLA, 2.2], [0.88, 0.166, 0.121, 0, -0.008, MEZCLILLA, 2.3], [0.95, 0.158, 0.113, 0, -0.002, MEZCLILLA, 2.3]], 20, () => ({ cadera: 1 }), { tapaA: true });
  M.tubo([[0.938, 0.163, 0.118, 0, 0, 0x4a2d1a, 2.3], [0.975, 0.16, 0.115, 0, 0, 0x4a2d1a, 2.3]], 20, () => ({ cadera: 1 })); M.geom(new THREE.BoxGeometry(0.06, 0.045, 0.014), 0xd9b04a, { cadera: 1 }, 0, 0.957, 0.119);
  /* Piernas y botas */
  for (const [l, s] of [['I', 1], ['D', -1]]) {
    const cx = s * 0.092, w = (x, y) => { const k = suave(0.44, 0.56, y), h = suave(0.82, 0.96, y), t = suave(0.06, 0.13, y); return { ['muslo' + l]: k * (1 - h * 0.6), cadera: h * 0.6 * k, ['pantorrilla' + l]: (1 - k) * t, ['pie' + l]: (1 - k) * (1 - t) }; }, d = tono(PIERNA, op.falda ? 1 : 1.22), o = tono(PIERNA, op.falda ? 0.96 : 0.8);
    M.tubo([[0.93, 0.086, 0.104, cx, -0.004, PIERNA], [0.84, 0.088, 0.1, cx, 0, PIERNA], [0.72, 0.08, 0.09, cx, 0.004, d], [0.6, 0.07, 0.077, cx, 0.006, d], [0.53, 0.064, 0.07, cx, 0.008, o], [0.5, 0.063, 0.069, cx, 0.008, PIERNA], [0.46, 0.062, 0.067, cx, 0.003, PIERNA], [0.36, 0.062, 0.069, cx, -0.01, PIERNA], [0.24, 0.056, 0.062, cx, -0.008, PIERNA], [0.15, 0.062, 0.067, cx, -0.004, o], [0.115, 0.066, 0.072, cx, -0.002, tono(PIERNA, 0.65)]], 14, w);
    const pie = { ['pie' + l]: 1 }; M.tubo([[0.17, 0.05, 0.056, cx, -0.006, BOTA], [0.1, 0.05, 0.058, cx, -0.004, BOTA]], 12, () => pie);
    M.geom(esf(14, 10), (x, y, z) => (y < 0.03 ? SUELA : z > 0.12 ? tono(BOTA, 0.8) : BOTA), pie, cx + s * 0.004, 0.055, 0.045, [0.052, 0.056, 0.135]); M.geom(new THREE.CylinderGeometry(0.05, 0.052, 0.03, 14), SUELA, pie, cx + s * 0.004, 0.012, 0.045, [1, 1, 2.6]); M.geom(new THREE.CylinderGeometry(0.04, 0.043, 0.035, 10), SUELA, pie, cx, 0.016, -0.055);
  }
  if (op.falda) M.tubo([[0.99, 0.162, 0.118, 0, 0, MEZCLILLA, 2.2], [0.88, 0.185, 0.14, 0, -0.004, MEZCLILLA, 2.2], [0.74, 0.212, 0.168, 0, 0, tono(MEZCLILLA, 1.1), 2.1], [0.58, 0.236, 0.196, 0, 0, MEZCLILLA, 2]], 18, (x, y) => { const k = suave(0.95, 0.7, y) * 0.62, l = lim(0.5 + x * 6, 0, 1); return { cadera: 1 - k, musloI: k * l, musloD: k * (1 - l) }; });
  /* Brazos: manga arremangada, antebrazo y mano */
  for (const [l, s] of [['I', 1], ['D', -1]]) {
    const b = 'brazo' + l, a = 'antebrazo' + l, h = 'mano' + l, w = (x, y) => { const k = suave(1.09, 1.18, y), p = suave(1.4, 1.47, y) * 0.6, m = suave(0.86, 0.91, y); return { [b]: k * (1 - p), pecho: k * p, [a]: (1 - k) * m, [h]: (1 - k) * (1 - m) }; };
    const an = [[1.468, 0.03, 0.05, s * 0.17, -0.008, CAMISA], [1.452, 0.056, 0.066, s * 0.182, -0.006, CAMISA], [1.41, 0.066, 0.072, s * 0.196, -0.003, CAMISA], [1.35, 0.061, 0.068, s * 0.2, 0, CAMISA], [1.3, 0.057, 0.064, s * 0.202, 0, CAMISA], [1.25, 0.055, 0.061, s * 0.203, 0, CAMISA], [1.2, 0.053, 0.058, s * 0.204, 0, CAMISA], [1.15, 0.053, 0.057, s * 0.205, -0.001, CAMISA], [1.11, 0.054, 0.058, s * 0.205, 0, CAMISA], [1.075, 0.056, 0.059, s * 0.205, 0.001, tono(CAMISA, 0.8)]];
    M.tubo(an, 16, w, { tapaA: true, col: (x, y, z, u) => (CAMISA2 && (Math.floor(u * 9) % 4 === 0 || Math.floor(y * 30) % 4 === 0) ? mezclaColor(CAMISA, CAMISA2, 0.42) : CAMISA) });
    M.tubo([[1.12, 0.042, 0.046, s * 0.205, 0, PIEL], [1.06, 0.042, 0.047, s * 0.206, 0.002, PIEL], [0.98, 0.036, 0.04, s * 0.208, 0.002, PIEL], [0.9, 0.027, 0.031, s * 0.21, 0, PIEL], [0.86, 0.027, 0.033, s * 0.21, 0.002, PIEL]], 12, w); if (s > 0) M.tubo([[0.925, 0.033, 0.036, s * 0.209, 0, 0x2a2a2e], [0.9, 0.033, 0.036, s * 0.21, 0, 0x2a2a2e]], 12, () => ({ [a]: 1 }));
    const m = { [h]: 1 }; M.geom(esf(10, 8), PIEL, m, s * 0.208, 0.825, 0.004, [0.021, 0.05, 0.04]); for (let i = 0; i < 4; i++) M.geom(new THREE.CapsuleGeometry(0.0095, 0.05, 2, 6), PIEL, m, s * 0.203, 0.768 + Math.abs(i - 1.4) * 0.006, 0.032 - i * 0.02, 1, 0, 0, -s * 0.18); M.geom(new THREE.CapsuleGeometry(0.011, 0.038, 2, 6), PIEL, m, s * 0.194, 0.822, 0.044, 1, -0.55, 0, -s * 0.2);
  }
  /* Cuello y cabeza */
  M.tubo([[1.45, 0.06, 0.062, 0, -0.012, PIEL2], [1.5, 0.052, 0.056, 0, -0.008, PIEL2], [1.56, 0.052, 0.058, 0, 0, PIEL2]], 14, (x, y) => ({ cuello: 1 - suave(1.5, 1.57, y), cabeza: suave(1.5, 1.57, y) }));
  const C = { cabeza: 1 }, barba = (x, y, z) => (op.bigote && z > -0.01 && y < 1.592 + Math.abs(x) * 0.32 && y < 1.62 ? mezclaColor(PIEL, PELO, 0.38) : PIEL);
  M.tubo([[1.535, 0.03, 0.036, 0, 0.044, PIEL], [1.545, 0.05, 0.06, 0, 0.034, PIEL], [1.565, 0.061, 0.078, 0, 0.022, PIEL], [1.595, 0.069, 0.088, 0, 0.014, PIEL], [1.63, 0.074, 0.094, 0, 0.008, PIEL], [1.665, 0.077, 0.097, 0, 0.003, PIEL], [1.7, 0.077, 0.097, 0, 0, PIEL], [1.735, 0.07, 0.09, 0, -0.002, PIEL], [1.76, 0.05, 0.066, 0, -0.004, PIEL]], 22, () => C, { tapaA: true, tapaB: true, col: barba });
  M.geom(esf(8, 6), PIEL, C, 0, 1.634, 0.108, [0.0125, 0.019, 0.016]); M.geom(new THREE.ConeGeometry(0.0125, 0.05, 6), PIEL, C, 0, 1.655, 0.1, [1, 1, 0.9], -0.2);
  for (const s of [-1, 1]) { M.geom(esf(8, 6), 0xf4efe8, C, s * 0.029, 1.668, 0.088, [0.0135, 0.0085, 0.009]); M.geom(esf(6, 5), 0x2a170d, C, s * 0.029, 1.668, 0.0945, [0.0062, 0.0068, 0.005]); M.geom(new THREE.BoxGeometry(0.036, 0.008, 0.012), PELO, C, s * 0.03, 1.687, 0.093, 1, 0, s * 0.25, -s * 0.12); M.geom(esf(8, 6), PIEL2, C, s * 0.079, 1.648, -0.002, [0.011, 0.027, 0.018]); }
  M.geom(esf(8, 5), 0x8a4a38, C, 0, 1.596, 0.095, [0.022, 0.0065, 0.009]); if (op.bigote) M.geom(new THREE.BoxGeometry(0.042, 0.009, 0.01), PELO, C, 0, 1.612, 0.1);
  // Pelo en la nuca y patillas, y gorra con visera
  M.tubo([[1.572, 0.062, 0.078, 0, -0.012, PELO], [1.6, 0.074, 0.092, 0, -0.008, PELO], [1.65, 0.081, 0.101, 0, -0.004, PELO], [1.7, 0.082, 0.102, 0, -0.002, PELO]], 18, () => C, { desde: 1.25, hasta: TAU - 1.25 });
  if (op.melena) M.tubo([[1.36, 0.075, 0.05, 0, -0.085, PELO], [1.45, 0.088, 0.062, 0, -0.07, PELO], [1.56, 0.092, 0.094, 0, -0.03, PELO], [1.68, 0.09, 0.11, 0, -0.012, PELO]], 16, (x, y) => ({ cabeza: suave(1.36, 1.5, y), cuello: 1 - suave(1.36, 1.5, y) }), { desde: 1.15, hasta: TAU - 1.15 });
  if (op.tocado !== 'gorra') M.tubo([[1.66, 0.083, 0.103, 0, -0.006, PELO], [1.72, 0.085, 0.105, 0, -0.006, PELO], [1.765, 0.07, 0.09, 0, -0.01, PELO], [1.79, 0.035, 0.05, 0, -0.012, PELO], [1.796, 0.002, 0.002, 0, -0.012, PELO]], 18, () => C, { desde: 0.95, hasta: TAU - 0.95 }), M.tubo([[1.728, 0.083, 0.106, 0, -0.002, PELO], [1.768, 0.068, 0.09, 0, -0.006, PELO], [1.796, 0.004, 0.004, 0, -0.012, PELO]], 18, () => C);
  if (op.tocado === 'sombrero') { M.tubo([[1.722, 0.21, 0.235, 0, 0, GORRA], [1.712, 0.15, 0.175, 0, 0, GORRA], [1.716, 0.088, 0.108, 0, 0, tono(GORRA, 0.7)], [1.75, 0.09, 0.11, 0, 0, tono(GORRA, 0.45)], [1.752, 0.089, 0.109, 0, 0, GORRA], [1.82, 0.078, 0.1, 0, 0, GORRA], [1.835, 0.04, 0.06, 0, 0, tono(GORRA, 0.85)], [1.825, 0.004, 0.02, 0, 0, tono(GORRA, 0.8)]], 22, () => C); }
  if (op.tocado === 'gorra') {
  const g2 = tono(GORRA, 0.8); M.tubo([[1.688, 0.087, 0.107, 0, 0, g2], [1.704, 0.088, 0.108, 0, 0, GORRA], [1.74, 0.086, 0.106, 0, -0.002, GORRA], [1.775, 0.07, 0.089, 0, -0.006, GORRA], [1.796, 0.04, 0.054, 0, -0.008, GORRA], [1.803, 0.01, 0.012, 0, -0.008, g2]], 24, () => C, { col: (x, y, z, u, t, k) => (Math.abs((u * 6) % 1 - 0.5) > 0.47 ? g2 : k) }); M.geom(esf(6, 5), g2, C, 0, 1.804, -0.008, 0.009);
  const vis = new THREE.CylinderGeometry(0.088, 0.088, 0.008, 20, 1, false, -Math.PI / 2, Math.PI); M.geom(vis, g2, C, 0, 1.692, 0.06, [0.95, 1, 1.3], 0.16);
  }
  return M;
}

/** Geometría lista para compartir entre varios personajes con el mismo aspecto. */
export function geometriaPersonaje(op = {}) {
  const M = construirMalla({ ...ASPECTO, ...op }), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(M.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(M.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(M.sw, 4)); g.setIndex(M.i); return g;
}
let _mat = null;
export function crearPersonaje(op = {}, geometria = null) {
  _mat ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const huesos = {}, lista = HUESOS.map(([n, p, x, y, z]) => { const b = new THREE.Bone(), q = p ? HUESOS[IDX[p]] : [0, 0, 0, 0, 0]; b.name = n; b.position.set(x - q[2], y - q[3], z - q[4]); huesos[n] = b; if (p) huesos[p].add(b); return b; });
  const malla = new THREE.SkinnedMesh(geometria ?? geometriaPersonaje(op), _mat); malla.name = 'personaje'; malla.castShadow = malla.receiveShadow = true; malla.frustumCulled = false; malla.add(lista[0]); malla.bind(new THREE.Skeleton(lista));
  const grupo = new THREE.Group(); grupo.add(malla); return { grupo, malla, huesos };
}
