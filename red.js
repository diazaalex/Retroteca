/** Red vial: cruces y tramos con carriles. La usan el tráfico, las carreras y el GPS. */
import { CIUDADES, haySemaforo } from '../world/trazo.js';

/** Distancia de cada carril al centro de la calle, según su ancho. Se circula por la derecha. */
const carriles = (w) => (w >= 18 ? [3.1, 6.5] : w >= 16 ? [2.5, 5.7] : w >= 14 ? [2.5, 5.4] : w >= 10 ? [1.8] : [1.62]);

export class Red {
  constructor() {
    this.nodos = []; this.tramos = []; const id = {}; for (const c of CIUDADES) c.X.forEach((x, i) => c.Z.forEach((z, j) => { const n = { i: this.nodos.length, x: x.x, z: z.z, ax: x.ancho / 2, az: z.ancho / 2, clave: [c.id, i, j], semaforo: haySemaforo(c.id, i, j) ? { fase: 0 } : null, sale: [], reserva: null, espera: 0 }; id[c.id + i + j] = n; this.nodos.push(n); }));
    const une = (a, b, ancho, vel) => { for (const [p, q] of [[a, b], [b, a]]) { const dx = Math.sign(q.x - p.x), dz = Math.sign(q.z - p.z), t = { i: this.tramos.length, a: p, b: q, dx, dz, giro: Math.atan2(dx, dz), L: Math.hypot(q.x - p.x, q.z - p.z), ancho, carriles: carriles(ancho), vel, ini: dx ? p.ax : p.az, fin: dx ? q.ax : q.az }; p.sale.push(t); this.tramos.push(t); } };
    for (const c of CIUDADES) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const cerro = c.id === 'A' && j < 2; if (j < 4) une(id[c.id + i + j], id[c.id + i + (j + 1)], c.X[i].ancho, c.X[i].ancho >= 14 ? 13 : cerro ? 7.5 : 9.5); if (i < 4) une(id[c.id + i + j], id[c.id + (i + 1) + j], c.Z[j].ancho, c.Z[j].ancho >= 14 ? 13 : 9.5); }
    une(id.A24, id.B20, 14, 22); this.id = id;
  }
  /** Punto del carril a s metros del cruce de salida. */
  punto(t, k, s) { const o = t.carriles[Math.min(k, t.carriles.length - 1)]; return [t.a.x + t.dx * s - t.dz * o, t.a.z + t.dz * s + t.dx * o]; }
  /** Tramo más cercano a un punto (y a cuántos metros de su inicio). */
  tramoCerca(x, z) { let m = null; for (const t of this.tramos) { const s = Math.max(0, Math.min(t.L, (x - t.a.x) * t.dx + (z - t.a.z) * t.dz)), d = Math.hypot(x - t.a.x - t.dx * s, z - t.a.z - t.dz * s); if (!m || d < m.d) m = { t, s, d }; } return m; }
  /** Ruta más corta por calles entre dos puntos, como lista de [x, z]. */
  ruta(x0, z0, x1, z1) {
    const A = this.tramoCerca(x0, z0), B = this.tramoCerca(x1, z1), en = (p) => [p.t.a.x + p.t.dx * p.s, p.t.a.z + p.t.dz * p.s]; if (A.t === B.t || (A.t.a === B.t.b && A.t.b === B.t.a)) return [[x0, z0], en(A), en(B), [x1, z1]];
    const D = new Array(this.nodos.length).fill(1e9), P = new Array(this.nodos.length).fill(-1), ab = new Set(); D[A.t.a.i] = A.s; D[A.t.b.i] = A.t.L - A.s; ab.add(A.t.a.i); ab.add(A.t.b.i);
    while (ab.size) { let u = -1; for (const k of ab) if (u < 0 || D[k] < D[u]) u = k; ab.delete(u); for (const t of this.nodos[u].sale) { const d = D[u] + t.L; if (d < D[t.b.i] - 1e-6) { D[t.b.i] = d; P[t.b.i] = u; ab.add(t.b.i); } } }
    let u = D[B.t.a.i] + B.s < D[B.t.b.i] + B.t.L - B.s ? B.t.a.i : B.t.b.i; const r = []; while (u >= 0) { r.unshift([this.nodos[u].x, this.nodos[u].z]); u = P[u]; } return [[x0, z0], en(A), ...r, en(B), [x1, z1]];
  }
  static largo(r) { let L = 0; for (let i = 1; i < r.length; i++) L += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); return L; }
}
