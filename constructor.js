/**
 * Constructor de geometría: junta miles de piezas en pocas mallas (una por material),
 * que es lo que permite dibujar la ciudad con pocas llamadas a la tarjeta gráfica.
 *
 * Trabaja en un marco local (origen + giro en múltiplos de 90°), así un edificio se
 * describe una sola vez "viendo al frente" y se coloca hacia cualquier calle.
 */
import * as THREE from 'three';

const _colores = new Map();
export function color(c) {
  if (typeof c !== 'number') return c;
  if (!_colores.has(c)) { const k = new THREE.Color(c); _colores.set(c, [k.r, k.g, k.b]); }
  return _colores.get(c);
}
export const tono = (c, f) => { const k = color(c); return [k[0] * f, k[1] * f, k[2] * f]; };
export const mezclaColor = (a, b, t) => { const p = color(a), q = color(b); return [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * t); };

class Capa {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}

export class Constructor {
  /** @param colisiones  si se pasa, solido() también registra colisión */
  constructor(colisiones = null) {
    this.capas = new Map(); this.col = colisiones;
    this.marco(0, 0, 0, 0);
  }
  /** Origen (x,y,z) y giro en cuartos de vuelta. giro 0: el frente local +Z mira al sur. */
  marco(x, y, z, giro = 0) {
    this.ox = x; this.oy = y; this.oz = z; this.giro = ((giro % 4) + 4) % 4;
    this.cs = [1, 0, -1, 0][this.giro]; this.sn = [0, 1, 0, -1][this.giro];
    return this;
  }
  mundo(x, y, z) { return [this.ox + x * this.cs + z * this.sn, this.oy + y, this.oz - x * this.sn + z * this.cs]; }
  capa(k) { if (!this.capas.has(k)) this.capas.set(k, new Capa()); return this.capas.get(k); }

  vertice(l, x, y, z, nx, ny, nz, u, v, c) {
    if (typeof c === 'number') c = color(c);
    l.p.push(this.ox + x * this.cs + z * this.sn, this.oy + y, this.oz - x * this.sn + z * this.cs);
    l.n.push(nx * this.cs + nz * this.sn, ny, -nx * this.sn + nz * this.cs);
    l.u.push(u, v); l.c.push(c[0], c[1], c[2]);
    return l.p.length / 3 - 1;
  }

  /** Cuadrilátero a,b,c,d en sentido antihorario. uv = [u0,v0,u1,v1]. */
  quad(k, a, b, c, d, col, uv = [0, 0, 1, 1], colB = null) {
    const l = this.capa(k), q = color(col), qb = colB ? color(colB) : q;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const m = Math.hypot(nx, ny, nz) || 1;
    nx /= m; ny /= m; nz /= m;
    const i = this.vertice(l, ...a, nx, ny, nz, uv[0], uv[1], q);
    this.vertice(l, ...b, nx, ny, nz, uv[2], uv[1], q);
    this.vertice(l, ...c, nx, ny, nz, uv[2], uv[3], qb);
    this.vertice(l, ...d, nx, ny, nz, uv[0], uv[3], qb);
    l.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  /**
   * Caja de (x0,y0,z0) a (x1,y1,z1) con textura en metros (esc = metros por repetición).
   * sin: caras a omitir: 'n' atrás, 's' frente, 'e','o' lados, 't' techo, 'b' base.
   */
  caja(k, x0, y0, z0, x1, y1, z1, col, { esc = 4, sin = 'b', colT = null, pie = 1 } = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
    const c = color(col), ct = colT !== null ? color(colT) : c, abajo = pie === 1 ? c : tono(c, pie), e = 1 / esc;
    const lado = (a, b, u0, u1) => this.quad(k, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], abajo, [u0 * e, y0 * e, u1 * e, y1 * e], c);
    if (!sin.includes('s')) lado([x0, z1], [x1, z1], x0, x1);
    if (!sin.includes('n')) lado([x1, z0], [x0, z0], -x1, -x0);
    if (!sin.includes('e')) lado([x1, z1], [x1, z0], -z1, -z0);
    if (!sin.includes('o')) lado([x0, z0], [x0, z1], z0, z1);
    if (!sin.includes('t')) this.quad(k, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], ct, [x0 * e, -z1 * e, x1 * e, -z0 * e]);
    if (!sin.includes('b')) this.quad(k, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c, [x0 * e, z0 * e, x1 * e, z1 * e]);
  }
  /** Colisión en coordenadas locales. */
  choque(x0, y0, z0, x1, y1, z1, fino = false) {
    if (!this.col) return;
    const a = this.mundo(x0, y0, z0), b = this.mundo(x1, y1, z1);
    this.col.caja(a[0], a[1], a[2], b[0], b[1], b[2], fino);
  }
  choqueCilindro(x, z, r, y0, y1, fino = true) {
    if (!this.col) return;
    const a = this.mundo(x, y0, z); this.col.cilindro(a[0], a[2], r, a[1], a[1] + (y1 - y0), fino);
  }
  /** Caja con colisión. */
  solido(k, x0, y0, z0, x1, y1, z1, col, op = {}) {
    this.caja(k, x0, y0, z0, x1, y1, z1, col, op); this.choque(x0, y0, z0, x1, y1, z1, op.fino);
  }

  /** Cilindro o cono truncado vertical. */
  cilindro(k, x, y0, z, r0, r1, alto, seg, col, { tapa = true, colT = null, esc = 2, desde = 0, hasta = Math.PI * 2 } = {}) {
    const l = this.capa(k), c = color(col), ct = colT !== null ? color(colT) : c, y1 = y0 + alto;
    const base = l.p.length / 3, incl = (r0 - r1) / alto;
    for (let i = 0; i <= seg; i++) {
      const a = desde + (i / seg) * (hasta - desde), s = Math.sin(a), q = Math.cos(a), m = 1 / Math.hypot(1, incl), u = (a * r0) / esc;
      this.vertice(l, x + s * r0, y0, z + q * r0, s * m, incl * m, q * m, u, y0 / esc, c);
      this.vertice(l, x + s * r1, y1, z + q * r1, s * m, incl * m, q * m, u, y1 / esc, c);
      if (i < seg) { const b = base + i * 2; l.i.push(b, b + 2, b + 3, b, b + 3, b + 1); }
    }
    if (tapa && r1 > 0.001) {
      const m = this.vertice(l, x, y1, z, 0, 1, 0, 0, 0, ct);
      for (let i = 0; i <= seg; i++) { const a = desde + (i / seg) * (hasta - desde); this.vertice(l, x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1, 0, 1, 0, (Math.sin(a) * r1) / esc, (Math.cos(a) * r1) / esc, ct); }
      for (let i = 0; i < seg; i++) l.i.push(m, m + 1 + i, m + 2 + i);
    }
  }
  /** Barra redonda entre dos puntos (tubos, barrotes, toldos). */
  barra(k, a, b, r, col, seg = 5) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
    const g = new THREE.CylinderGeometry(r, r, L, seg, 1, true);
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
    this.geom(k, g, col);
  }
  /** Agrega cualquier BufferGeometry de Three (ya colocada en el marco local). */
  geom(k, g, col, { x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0, deg = null } = {}) {
    if (x || y || z || s !== 1 || ry || rx || rz) {
      const e = typeof s === 'number' ? [s, s, s] : s;
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...e)));
    }
    const l = this.capa(k), base = l.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, c = color(col);
    let y0 = Infinity, y1 = -Infinity;
    if (deg) for (let i = 0; i < P.count; i++) { y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
    for (let i = 0; i < P.count; i++) {
      const cc = deg ? mezclaColor(deg, c, (P.getY(i) - y0) / (y1 - y0 || 1)) : c;
      this.vertice(l, P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), U ? U.getX(i) : 0, U ? U.getY(i) : 0, cc);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) l.i.push(base + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) l.i.push(base + i);
    g.dispose();
  }

  /** Superficie curva a partir de filas de puntos P[j][i], con normales suaves. */
  rejilla(k, P, col, voltear = false) {
    const l = this.capa(k), b = l.p.length / 3, n = P[0].length, m = P.length, c = typeof col === 'function' ? null : color(col), sg = voltear ? -1 : 1;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const q = P[j][i], a = P[j][Math.max(0, i - 1)], e = P[j][Math.min(n - 1, i + 1)], f = P[Math.max(0, j - 1)][i], g = P[Math.min(m - 1, j + 1)][i];
      const ux = e[0] - a[0], uy = e[1] - a[1], uz = e[2] - a[2], vx = g[0] - f[0], vy = g[1] - f[1], vz = g[2] - f[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = sg / (Math.hypot(nx, ny, nz) || 1);
      this.vertice(l, q[0], q[1], q[2], nx * L, ny * L, nz * L, 0, 0, c ?? color(col(i, j, q)));
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { const a = b + j * n + i, e = a + n; if (voltear) l.i.push(a, e + 1, a + 1, a, e, e + 1); else l.i.push(a, a + 1, e + 1, a, e + 1, e); }
  }

  /** Convierte las capas en mallas de Three. */
  mallas(materiales, { sombra = true, recibe = true } = {}) {
    const g = new THREE.Group();
    for (const [k, l] of this.capas) {
      if (!l.i.length) continue;
      const m = new THREE.Mesh(l.geometria(), materiales[k]);
      if (!materiales[k]) throw new Error('Material desconocido: ' + k);
      m.castShadow = sombra && !materiales[k].userData.sinSombra; m.receiveShadow = recibe;
      m.matrixAutoUpdate = false; m.name = k; g.add(m);
    }
    this.capas.clear();
    return g;
  }
  /** Una sola geometría (para objetos instanciados). */
  unaGeometria(k = 'liso') { const g = this.capa(k).geometria(); this.capas.clear(); return g; }
}
