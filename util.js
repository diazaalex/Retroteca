/** Utilidades matemáticas compartidas. */
export const lim = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mezcla = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Suavizado exponencial independiente de los FPS. */
export const amortigua = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const TAU = Math.PI * 2;
export const difAngulo = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

/** Azar con semilla: la ciudad sale idéntica en cada partida y en cada equipo. */
export function azar(semilla) {
  let s = semilla >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.entre = (a, b) => a + (b - a) * r();
  r.entero = (a, b) => Math.floor(r.entre(a, b + 1));
  r.de = (lista) => lista[Math.floor(r() * lista.length)];
  r.prob = (p) => r() < p;
  return r;
}
