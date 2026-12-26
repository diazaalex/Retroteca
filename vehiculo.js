/**
 * Física de un vehículo: motor, frenos, dirección con agarre limitado (derrapa si te pasas),
 * pendientes, saltos y choques. El cuerpo se representa con círculos a lo largo del eje,
 * suficiente para chocar bien contra muros, postes y otros autos con muy poco cálculo.
 */
import * as THREE from 'three';
import { TIPOS } from './especificaciones.js';
import { ejes } from './modelos.js';
import { pavimentado, LIMITES } from '../world/trazo.js';
import { amortigua, lim } from '../util.js';

let serie = 1; const _q = { x: 0, y: 0, z: 0 };
export class Vehiculo {
  constructor(tipo, x, z, giro = 0, color = 0xffffff) {
    this.id = serie++; this.tipo = tipo; this.esp = TIPOS[tipo]; this.pos = new THREE.Vector3(x, 0, z); this.vel = new THREE.Vector3(); this.giro = giro; this.w = 0; this.dir = 0; this.color = color; this.rin = 0xc9ccd0; this.polarizado = 0; this.motor = 0; this.combustible = this.esp.tanque * 0.8; this.dano = 0;
    this.modo = 'quieto'; // quieto | jugador | ia | suelto
    this.pitch = 0; this.roll = 0; this.balanceo = 0; this.cabeceo = 0; this.rodada = 0; this.enPiso = true; this.vy = 0; this.yVis = 0; this.vf = 0; this.vl = 0; this.pend = 0; this.freno = false; this.motorOn = false; this.golpe = 0; this.derrape = 0; this.mat = new THREE.Matrix4(); this.quat = new THREE.Quaternion();
    const L = this.esp.L, r = this.radio = this.esp.dos ? 0.36 : this.esp.W * 0.5, n = this.esp.dos ? 2 : Math.max(3, Math.ceil(L / (r * 1.6))); this.circulos = Array.from({ length: n }, (_, i) => -L / 2 + r + ((L - 2 * r) * i) / (n - 1)); this.k2 = (L * L + this.esp.W ** 2) / 12; this.ejes = ejes(this.esp); this.alcance = L / 2 + 0.3;
  }
  get masa() { return this.esp.masa; }
  get kmh() { return Math.abs(this.vf) * 3.6; }
  frente(d = 1) { return [this.pos.x + Math.sin(this.giro) * d, this.pos.z + Math.cos(this.giro) * d]; }
  colocar(col, x = this.pos.x, z = this.pos.z, giro = this.giro, yMax = 200) { this.pos.set(x, 0, z); this.giro = giro; this.pos.y = col.piso(x, z, yMax === 200 ? col.suelo(x, z) + 2.5 : yMax, 0.05); this.vel.set(0, 0, 0); this.w = 0; this.vy = 0; this.vf = 0; this.yVis = this.pos.y; this.asentar(col, 1); }

  /** Lee la altura bajo las cuatro ruedas; devuelve la altura media y guarda la inclinación. */
  asentar(col, dt, simple = false) {
    const s = Math.sin(this.giro), c = Math.cos(this.giro), p = this.pos, v = this.esp.via, y0 = p.y + 0.5, [za, zb] = this.ejes, h = (z, x) => (simple ? col.suelo(p.x + s * z + c * x, p.z + c * z - s * x) : col.piso(p.x + s * z + c * x, p.z + c * z - s * x, y0, 0.04));
    let di, dd, ti, td; if (v && !simple) { di = h(za, v); dd = h(za, -v); ti = h(zb, v); td = h(zb, -v); } else { di = dd = h(za, 0); ti = td = h(zb, 0); }
    const f = (di + dd) / 2, t = (ti + td) / 2, medio = f + (t - f) * (za / (za - zb)); this.pend = lim((f - t) / this.esp.base, -0.8, 0.8);
    if (this.enPiso) { this.pitch = amortigua(this.pitch, -Math.atan(this.pend), 14, dt); this.roll = amortigua(this.roll, v ? Math.atan(lim((di + ti - dd - td) / (4 * v), -0.6, 0.6)) : 0, 14, dt); } return medio;
  }

  /** ctrl = { acel: -1..1, dir: -1..1 (derecha +), freno: mano } */
  fisica(dt, ctrl, col, mojado = 0) { const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n; for (let i = 0; i < n; i++) this._paso(h, ctrl, col, mojado); this._postura(dt, ctrl); }
  _paso(h, ctrl, col, mojado) {
    const E = this.esp, p = this.pos, v = this.vel, s = Math.sin(this.giro), c = Math.cos(this.giro), pav = pavimentado(p.x, p.z), mu = E.mu * (pav ? 1 - 0.28 * mojado : 0.66 - 0.1 * mojado); let vf = v.x * s + v.z * c, vl = v.x * c - v.z * s; const piso = this.asentar(col, h);
    if (this.enPiso) {
      let a = 0; const g = ctrl.acel, vacio = this.combustible <= 0 && this.modo === 'jugador', fuerza = E.acel * (1 + this.motor * 0.16) * (1 - this.dano * 0.0035) * (pav ? 1 : 0.8), vm = E.vmax * (1 + this.motor * 0.07) * (vacio ? 0.1 : 1);
      if (g > 0) a += vf > -0.5 ? fuerza * g * Math.max(0, 1 - (vf / vm) ** 2) * (vf < 3 ? 0.75 + vf * 0.08 : 1) : E.freno * g; else if (g < 0) a += vf > 0.6 ? E.freno * g * mu : fuerza * 0.6 * g * Math.max(0, 1 + vf / (vacio ? 2 : 9)); else a -= Math.sign(vf) * Math.min(Math.abs(vf) / h, 0.9);
      if (ctrl.freno) a -= Math.sign(vf) * Math.min(Math.abs(vf) / h, E.freno * 0.55); a -= vf * 0.018 + (pav ? 0 : vf * 0.09); const cuesta = 9.8 * Math.sin(Math.atan(this.pend)) * 0.8; if (Math.abs(vf) > 0.25 || g) a -= cuesta; else if (!g) { vf = 0; }
      vf += a * h; const tope = mu * 11.5 * (ctrl.freno ? 0.36 : 1) * h; vl -= lim(vl * Math.min(1, 13 * h), -tope, tope);
      const dMax = 0.62 / (1 + (Math.abs(vf) / 15) ** 1.7); this.dir = amortigua(this.dir, ctrl.dir * dMax, 8, h); let w = (-vf * Math.tan(this.dir)) / E.base * (ctrl.freno && Math.abs(vf) > 5 ? 1.55 : 1); const wm = (mu * 11.8) / Math.max(3, Math.abs(vf)); w = lim(w, -wm, wm); this.w = amortigua(this.w, w, ctrl.freno ? 4 : 9, h);
      v.x = s * vf + c * vl; v.z = c * vf - s * vl;
    } else this.w = amortigua(this.w, 0, 0.4, h);
    this.giro += this.w * h; p.x += v.x * h; p.z += v.z * h; this.vf = vf; this.vl = vl; this.derrape = this.enPiso ? Math.max(0, Math.abs(vl) - 1.6 + (ctrl.freno && Math.abs(vf) > 4 ? 2 : 0)) : 0;
    // Altura: pegado al piso o en el aire si la rampa se acaba
    if (this.enPiso) { const baja = p.y - piso; if (baja > 0.1 && this.vy > -1 && Math.abs(vf) > 7 && baja > Math.abs(vf) * h * 0.45) { this.enPiso = false; this.vy = lim(vf * this.pendPrev, -2, 9); } else { p.y = baja > 0.02 ? Math.max(piso, p.y - (3 + Math.abs(vf) * 0.8) * h) : piso; this.vy = 0; } this.pendPrev = this.pend; }
    else { this.vy -= 13 * h; p.y += this.vy * h; this.pitch = amortigua(this.pitch, lim(-this.vy * 0.03, -0.3, 0.35), 1.5, h); if (p.y <= piso) { p.y = piso; if (this.vy < -7) this._impacto(-this.vy * 0.55, 0, 1); this.cabeceo += lim(-this.vy * 0.012, 0, 0.12); this.enPiso = true; this.vy = 0; } }
    p.x = lim(p.x, LIMITES.x0, LIMITES.x1); p.z = lim(p.z, LIMITES.z0, LIMITES.z1); this._muros(col);
  }
  _muros(col) {
    const p = this.pos;
    for (const d of this.circulos) { const s = Math.sin(this.giro), c = Math.cos(this.giro); _q.x = p.x + s * d; _q.y = p.y; _q.z = p.z + c * d; const x = _q.x, z = _q.z; if (!col.resolver(_q, this.radio, this.esp.H * 0.9, 0.34)) continue; const dx = _q.x - x, dz = _q.z - z, L = Math.hypot(dx, dz); if (L < 1e-5) continue; p.x += dx; p.z += dz; this.impulso(dx / L, dz / L, d, 0.22, Infinity); }
  }
  /** Rebote en la normal (nx,nz) aplicado a la distancia d del centro. */
  impulso(nx, nz, d, e, otraMasa, vnExtra = 0) {
    const s = Math.sin(this.giro), c = Math.cos(this.giro), ln = c * nx - s * nz, vx = this.vel.x + this.w * d * c, vz = this.vel.z - this.w * d * s, vn = vx * nx + vz * nz - vnExtra; if (vn >= 0) return 0;
    const inv = 1 + (d * ln) ** 2 / this.k2, f = otraMasa === Infinity ? 1 : otraMasa / (this.masa + otraMasa), J = (-(1 + e) * vn * f) / inv; this.vel.x += nx * J; this.vel.z += nz * J; this.w = lim(this.w + (J * d * ln) / this.k2, -3.5, 3.5);
    // Fricción al rozar
    const tx = -nz, tz = nx, vt = this.vel.x * tx + this.vel.z * tz, fr = lim(vt * 0.06, -0.35 * J, 0.35 * J); this.vel.x -= tx * fr; this.vel.z -= tz * fr; this._impacto(-vn * f, nx, nz); return -vn;
  }
  _impacto(v, nx, nz) { if (v < 1.2) return; this.golpe = Math.max(this.golpe, v); this.golpeDir = [nx, nz]; if (v > 4) this.dano = Math.min(100, this.dano + (v - 4) * 1.5); }
  /** Balanceo de la carrocería y giro de ruedas. */
  _postura(dt, ctrl) {
    const E = this.esp, a = (this.vf - (this.vfPrev ?? this.vf)) / Math.max(dt, 1e-3); this.vfPrev = this.vf; this.cabeceo = amortigua(this.cabeceo, lim(-a * 0.0045, -0.045, 0.06), 7, dt); const g = this.w * this.vf; this.balanceo = amortigua(this.balanceo, E.dos ? lim(-Math.atan(g / 9.8), -0.75, 0.75) : lim(g * 0.0062, -0.07, 0.07), E.dos ? 7 : 6, dt); this.rodada += (this.vf * dt) / E.rueda; this.freno = ctrl.acel < 0 && this.vf > 0.5 ? true : !!ctrl.freno;
    this.matriz(dt);
  }
  matriz(dt = 1) { this.yVis = Math.abs(this.yVis - this.pos.y) > 1.5 ? this.pos.y : this.enPiso ? amortigua(this.yVis, this.pos.y, 20, dt) : this.pos.y; _e.set(this.pitch + this.cabeceo, this.giro, this.roll + this.balanceo, 'YXZ'); this.quat.setFromEuler(_e); this.mat.compose(_v.set(this.pos.x, this.yVis, this.pos.z), this.quat, _uno); }
  /** Punto local (x izquierda, y arriba, z frente) a mundo. */
  punto(x, y, z, t = new THREE.Vector3()) { return t.set(x, y, z).applyMatrix4(this.mat); }
  gastar(dt, acel) { const c = (0.012 + Math.abs(acel) * 0.05 + Math.abs(this.vf) * 0.0012) * this.esp.consumo * dt; this.combustible = Math.max(0, this.combustible - c); }
}
const _e = new THREE.Euler(), _v = new THREE.Vector3(), _uno = new THREE.Vector3(1, 1, 1);

/** Choque entre dos vehículos. */
export function chocarVehiculos(a, b) {
  const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, R = a.alcance + b.alcance; if (dx * dx + dz * dz > R * R || Math.abs(a.pos.y - b.pos.y) > 2) return 0;
  let fuerte = 0; const sa = Math.sin(a.giro), ca = Math.cos(a.giro), sb = Math.sin(b.giro), cb = Math.cos(b.giro), r = a.radio + b.radio;
  for (const i of a.circulos) for (const j of b.circulos) {
    const x = a.pos.x + sa * i - b.pos.x - sb * j, z = a.pos.z + ca * i - b.pos.z - cb * j, d = Math.hypot(x, z); if (d >= r || d < 1e-4) continue;
    const nx = x / d, nz = z / d, m = b.masa / (a.masa + b.masa), e = r - d; a.pos.x += nx * e * m; a.pos.z += nz * e * m; b.pos.x -= nx * e * (1 - m); b.pos.z -= nz * e * (1 - m);
    const vb = (b.vel.x + b.w * j * cb) * nx + (b.vel.z - b.w * j * sb) * nz, va = (a.vel.x + a.w * i * ca) * nx + (a.vel.z - a.w * i * sa) * nz, rel = va - vb; if (rel >= 0) continue; a.impulso(nx, nz, i, 0.25, b.masa, vb); b.impulso(-nx, -nz, j, 0.25, a.masa, -va); fuerte = Math.max(fuerte, -rel);
  }
  return fuerte;
}
