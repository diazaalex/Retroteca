/**
 * Colisiones estáticas: cajas alineadas a los ejes y cilindros verticales,
 * guardados en una cuadrícula para consultar solo lo que está cerca.
 */
import { suelo, terreno } from './trazo.js';

const CELDA = 8;
const llave = (i, j) => i * 4096 + j;

export class Colisiones {
  /** Suelo firme sin contar objetos (rápido, para lo que está lejos). */
  suelo(x, z) { return suelo(x, z); }
  constructor() { this.celdas = new Map(); this.total = 0; }

  _meter(o, x0, z0, x1, z1) {
    this.total++;
    for (let i = Math.floor(x0 / CELDA); i <= Math.floor(x1 / CELDA); i++)
      for (let j = Math.floor(z0 / CELDA); j <= Math.floor(z1 / CELDA); j++) {
        const k = llave(i + 512, j + 512);
        if (!this.celdas.has(k)) this.celdas.set(k, []);
        this.celdas.get(k).push(o);
      }
  }
  /** fino = true: no estorba a la cámara (postes, rejas, macetas). */
  caja(x0, y0, z0, x1, y1, z1, fino = false) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    this._meter({ x0, y0, z0, x1, y1, z1, fino }, x0, z0, x1, z1);
  }
  cilindro(x, z, r, y0, y1, fino = true) {
    this._meter({ x, z, r, y0, y1, fino }, x - r, z - r, x + r, z + r);
  }

  /** Recorre los objetos de las celdas que toca un rectángulo. */
  _cerca(x0, z0, x1, z1, f) {
    for (let i = Math.floor(x0 / CELDA); i <= Math.floor(x1 / CELDA); i++)
      for (let j = Math.floor(z0 / CELDA); j <= Math.floor(z1 / CELDA); j++) {
        const lista = this.celdas.get(llave(i + 512, j + 512));
        if (lista) for (let n = 0; n < lista.length; n++) f(lista[n]);
      }
  }

  /** Altura del piso más alto bajo (x,z) que no pase de yMax: suelo, escalón, azotea... */
  piso(x, z, yMax, margen = 0.1) {
    let y = suelo(x, z);
    this._cerca(x - margen, z - margen, x + margen, z + margen, (o) => {
      if (o.y1 > yMax || o.y1 <= y) return;
      if (o.r === undefined) {
        if (x > o.x0 - margen && x < o.x1 + margen && z > o.z0 - margen && z < o.z1 + margen) y = o.y1;
      } else if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + margen) ** 2) y = o.y1;
    });
    return y;
  }

  /** Techo más bajo por encima de la cabeza. */
  techo(x, z, yMin, margen = 0.15) {
    let y = Infinity;
    this._cerca(x - margen, z - margen, x + margen, z + margen, (o) => {
      if (o.r !== undefined || o.y0 < yMin || o.y0 >= y) return;
      if (x > o.x0 - margen && x < o.x1 + margen && z > o.z0 - margen && z < o.z1 + margen) y = o.y0;
    });
    return y;
  }

  /** Saca al personaje (cilindro) de las paredes. Devuelve true si tocó algo. */
  resolver(p, radio, alto, escalon) {
    let toco = false;
    for (let vuelta = 0; vuelta < 3; vuelta++) {
      let movio = false;
      this._cerca(p.x - radio, p.z - radio, p.x + radio, p.z + radio, (o) => {
        if (o.y1 <= p.y + escalon || o.y0 >= p.y + alto) return;
        if (o.r === undefined) {
          const cx = Math.max(o.x0, Math.min(p.x, o.x1)), cz = Math.max(o.z0, Math.min(p.z, o.z1));
          const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= radio * radio) return;
          if (d2 > 1e-9) {
            const d = Math.sqrt(d2), s = (radio - d) / d;
            p.x += dx * s; p.z += dz * s;
          } else {
            // El centro quedó adentro: salir por la cara más cercana.
            const a = p.x - o.x0, b = o.x1 - p.x, c = p.z - o.z0, e = o.z1 - p.z, m = Math.min(a, b, c, e);
            if (m === a) p.x = o.x0 - radio; else if (m === b) p.x = o.x1 + radio;
            else if (m === c) p.z = o.z0 - radio; else p.z = o.z1 + radio;
          }
          movio = toco = true;
        } else {
          const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 1e-6, r = o.r + radio;
          if (d >= r) return;
          p.x = o.x + (dx / d) * r; p.z = o.z + (dz / d) * r;
          movio = toco = true;
        }
      });
      if (!movio) break;
    }
    return toco;
  }

  /** Distancia libre desde un punto en una dirección (para que la cámara no atraviese muros). */
  rayo(ox, oy, oz, dx, dy, dz, max, grosor = 0.2) {
    let t = max;
    const ex = ox + dx * max, ez = oz + dz * max, g = grosor;
    this._cerca(Math.min(ox, ex) - g, Math.min(oz, ez) - g, Math.max(ox, ex) + g, Math.max(oz, ez) + g, (o) => {
      if (o.fino || o.r !== undefined) return;
      let a = 0, b = t;
      for (const [p, d, m0, m1] of [[ox, dx, o.x0 - g, o.x1 + g], [oy, dy, o.y0 - g, o.y1 + g], [oz, dz, o.z0 - g, o.z1 + g]]) {
        if (Math.abs(d) < 1e-7) { if (p < m0 || p > m1) return; continue; }
        const i = 1 / d; let c = (m0 - p) * i, e = (m1 - p) * i;
        if (c > e) { const q = c; c = e; e = q; }
        if (c > a) a = c; if (e < b) b = e;
        if (a > b) return;
      }
      if (a < t) t = a;
    });
    // Terreno
    for (let s = 0.5; s < t; s += 0.5) if (oy + dy * s < terreno(ox + dx * s, oz + dz * s) + 0.3) { t = Math.max(0.3, s - 0.4); break; }
    return t;
  }
}
