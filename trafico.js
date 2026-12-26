/**
 * Tráfico: autos que siguen su carril, guardan distancia, respetan semáforos y altos,
 * dan vuelta con curva y frenan ante peatones, choques o tu vehículo.
 * Solo existen cerca del jugador; los que quedan lejos se reciclan.
 */
import * as THREE from 'three';
import { COLORES } from '../vehicles/especificaciones.js';
import { Semaforos } from './semaforos.js';
import { config } from '../config.js';
import { azar, difAngulo, lim, amortigua } from '../util.js';

const MEZCLA = ['compacto', 'compacto', 'compacto', 'sedan', 'sedan', 'sedan', 'suv', 'suv', 'pickup', 'pickup', 'camion'], ROPA = [0xf2efe6, 0xd84a5e, 0x3f78c0, 0xf0c040, 0x57a06a, 0x9a5fb0, 0x333842], ALTO = 4.9;
export class Trafico {
  constructor(flota, red, col) { this.f = flota; this.red = red; this.col = col; this.autos = []; this.r = azar(Date.now() & 0xffff); this.t = 0; this.activo = true; this.personas = []; }
  get cupo() { return this.activo ? Math.round({ baja: 11, media: 16, alta: 22 }[config.calidad === 'auto' || config.calidad === 'propia' ? config.gamaDetectada : config.calidad] * config.trafico) : 0; }

  _nacer(cam, J) {
    const r = this.r; for (let q = 0; q < 14; q++) {
      const t = r.de(this.red.tramos), s = r.entre(t.ini + 8, t.L - t.fin - 12), k = r.entero(0, t.carriles.length - 1), [x, z] = this.red.punto(t, k, s), d = Math.hypot(x - J.x, z - J.z); if (s < 0 || d > 200 || d < 45) continue;
      if (d < 120) { const e = cam.matrixWorld.elements, dx = x - cam.position.x, dz = z - cam.position.z; if ((-e[8] * dx - e[10] * dz) / Math.hypot(dx, dz) > 0.35) continue; } if (this.f.v.some((v) => Math.hypot(v.pos.x - x, v.pos.z - z) < 13)) continue;
      let tipo = r.de(MEZCLA); if (tipo === 'camion' && t.vel < 9) tipo = 'pickup'; const v = this.f.crear(tipo, x, z, t.giro, r.de(COLORES), { modo: 'ia', conductor: r.de(ROPA), rin: r.prob(0.8) ? 0xc9ccd0 : 0x26272b }); v.trafico = { t, k, s, curva: null, sig: null, vel: t.vel * r.entre(0.85, 1.12), quieto: 0, alto: 0 }; v.vf = v.trafico.vel * 0.7; v.enPiso = true; this.autos.push(v); return;
    }
  }
  _quitar(v) { if (v.trafico?.nodo?.reserva === v) v.trafico.nodo.reserva = null; this.f.quitar(v); const i = this.autos.indexOf(v); if (i >= 0) this.autos.splice(i, 1); }
  /** Vacía las calles (para las carreras), empezando por lo que no se ve. */
  limpiar(p) { for (const v of [...this.autos]) if (Math.hypot(v.pos.x - p.x, v.pos.z - p.z) > 30 || v.modo === 'ia') this._quitar(v); }
  /** El jugador tomó este auto: deja de ser tráfico. */
  soltar(v) { if (v.trafico?.nodo?.reserva === v) v.trafico.nodo.reserva = null; v.trafico = null; const i = this.autos.indexOf(v); if (i >= 0) this.autos.splice(i, 1); }

  actualizar(dt, cam, jugador) {
    const J = jugador.pos; this.t -= dt; if (this.t <= 0) { this.t = 0.35; if (this.autos.length < this.cupo) this._nacer(cam, J); else if (this.autos.length > this.cupo + 2) this._quitar(this.autos[0]); }
    for (const v of [...this.autos]) {
      const d = Math.hypot(v.pos.x - J.x, v.pos.z - J.z), T = v.trafico; if (d > 250) { this._quitar(v); continue; }
      if (v.modo !== 'ia') { T.quieto += dt; const [x, z] = this._meta(T), a = Math.abs(difAngulo(v.giro, T.t.giro)); if ((v.reposo ?? 0) > 1.4 && v.dano < 60 && !T.curva && Math.hypot(v.pos.x - x, v.pos.z - z) < 60 && a < 0.7) { const s = (v.pos.x - T.t.a.x) * T.t.dx + (v.pos.z - T.t.a.z) * T.t.dz, [px, pz] = this.red.punto(T.t, T.k, s); if (Math.hypot(px - v.pos.x, pz - v.pos.z) < 3 && s < T.t.L - T.t.fin - 2) { v.modo = 'ia'; T.s = s; T.vuelve = 1; T.quieto = 0; v.vf = 0; continue; } } if (T.quieto > 25 && d > 60) this._quitar(v); continue; }
      this._conducir(v, T, dt, d, jugador); if (T.quieto > 22 && (d > 55 || T.quieto > 45)) this._quitar(v);
    }
  }
  _meta(T) { return this.red.punto(T.t, T.k, T.s); }
  /** Elige a dónde seguir en el próximo cruce. */
  _elegir(T) { const b = T.t.b, op = b.sale.filter((t) => t.b !== T.t.a), ang = (t) => difAngulo(T.t.giro, t.giro), n = T.t.carriles.length; let c = op.filter((t) => { const g = ang(t); return n === 1 || Math.abs(g) < 0.3 || (g > 0.3 ? T.k === 0 : T.k === n - 1); }); if (!c.length) c = op; if (!c.length) c = b.sale; const recto = c.filter((t) => Math.abs(ang(t)) < 0.3); return recto.length && this.r.prob(0.55) ? recto[0] : this.r.de(c); }

  /** Metros libres al frente dentro del ancho del auto. */
  _libre(v, jugador) {
    const s = Math.sin(v.giro), c = Math.cos(v.giro), L = v.esp.L / 2; let m = 60; const ve = (x, z, largo, ancho, ext) => { const dx = x - v.pos.x, dz = z - v.pos.z, f = dx * s + dz * c; if (f < 0 || f > 55) return; const l = Math.abs(dx * c - dz * s); if (l < v.esp.W / 2 + ancho + ext) m = Math.min(m, f - L - largo); };
    for (const o of this.f.v) { if (o === v || Math.abs(o.pos.x - v.pos.x) > 60 || Math.abs(o.pos.z - v.pos.z) > 60 || Math.abs(o.pos.y - v.pos.y) > 4) continue; const q = Math.abs(Math.sin(o.giro - v.giro)), contrario = Math.cos(o.giro - v.giro) < -0.7 && Math.abs(o.vf) > 1; ve(o.pos.x, o.pos.z, (o.esp.L / 2) * (1 - q) + (o.esp.W / 2) * q, (o.esp.W / 2) * (1 - q) + (o.esp.L / 2) * q, contrario ? -0.35 : o.modo === 'quieto' ? -0.04 : 0.12); }
    if (!jugador.vehiculo) ve(jugador.pos.x, jugador.pos.z, 0.3, 0.3, 0.45); for (const p of this.personas) ve(p.x, p.z, 0.3, 0.3, 0.35); return m;
  }
  _conducir(v, T, dt, dist, jugador) {
    const t = T.t, L = v.esp.L / 2; let vm = Math.min(T.vel, t.vel * 1.15), libre = this._libre(v, jugador); vm = Math.min(vm, Math.sqrt(Math.max(0, 2 * 3.4 * (libre - 2.1))));
    if (!T.curva) {
      const linea = t.L - t.fin - ALTO - L - T.s, b = t.b; T.sig ??= this._elegir(T); // distancia a la línea de alto
      if (linea < 45 && linea > -2.5) { let pasa = true; if (b.semaforo) { const c = Semaforos.color(b, t.dx ? 1 : 0); pasa = c === 2 || (c === 1 && linea < (v.vf * v.vf) / 7); if (pasa && difAngulo(t.giro, T.sig.giro) > 0.4 && linea < 6) { const viene = this.autos.some((o) => o !== v && o.trafico && !o.trafico.curva && o.trafico.t.b === b && o.trafico.t.dx === -t.dx && o.trafico.t.dz === -t.dz && o.trafico.t.L - o.trafico.s < 34 && o.vf > 2); if (viene && T.quieto < 7) pasa = false; } }
        else if (linea < 1.4 && v.vf < 0.7) { T.alto += dt; pasa = T.alto > 0.5 && (!b.reserva || b.reserva === v || T.alto > 9); if (pasa) { b.reserva = v; T.nodo = b; } } else pasa = b.reserva === v; if (!pasa) vm = Math.min(vm, Math.sqrt(Math.max(0, 2 * 3 * (linea - 0.25)))); else if (b.semaforo === null) vm = Math.min(vm, 5.5); }
      if (Math.abs(difAngulo(t.giro, T.sig.giro)) > 0.4) vm = Math.min(vm, Math.sqrt(16 + 2 * 2.6 * Math.max(0, linea + ALTO)));
    } else if (!T.curva.recta) vm = Math.min(vm, 5.2);
    const a = vm > v.vf ? 2.7 : -8; v.vf = lim(v.vf + a * dt, vm > v.vf ? 0 : Math.max(0, vm), Math.max(vm, v.vf)); if (v.vf < 0.05 && vm < 0.4) v.vf = 0; T.quieto = v.vf < 0.25 ? T.quieto + dt : 0; v.freno = vm < v.vf - 0.4 || v.vf < 0.3; let x, z, g = t.giro; T.pita = T.quieto > 8 && libre < 4;
    if (T.curva) { const C = T.curva; C.s += v.vf * dt; const u = Math.min(1, C.s / C.L), w = 1 - u; x = w * w * C.a[0] + 2 * w * u * C.c[0] + u * u * C.b[0]; z = w * w * C.a[1] + 2 * w * u * C.c[1] + u * u * C.b[1]; const dx = 2 * w * (C.c[0] - C.a[0]) + 2 * u * (C.b[0] - C.c[0]), dz = 2 * w * (C.c[1] - C.a[1]) + 2 * u * (C.b[1] - C.c[1]); g = Math.atan2(dx, dz); if (u >= 1) { if (t.b.reserva === v) t.b.reserva = null; T.nodo = null; T.t = T.sig; T.k = C.k; T.s = C.ini; T.curva = null; T.sig = null; T.alto = 0; T.vel = T.t.vel * this.r.entre(0.85, 1.12); } }
    else { T.s += v.vf * dt; [x, z] = this.red.punto(t, T.k, T.s); if (T.s >= t.L - t.fin - 0.8) { const n = T.sig, k = Math.min(n.carriles.length - 1, Math.abs(difAngulo(t.giro, n.giro)) < 0.3 ? T.k : difAngulo(t.giro, n.giro) > 0 ? 0 : n.carriles.length - 1), ini = n.ini + 0.8, a2 = this.red.punto(t, T.k, T.s), b2 = this.red.punto(n, k, ini), recta = Math.abs(difAngulo(t.giro, n.giro)) < 0.3, vuelta = Math.abs(difAngulo(t.giro, n.giro)) > 2.5, c = recta || vuelta ? [(a2[0] + b2[0]) / 2 + (vuelta ? t.dx * 6 : 0), (a2[1] + b2[1]) / 2 + (vuelta ? t.dz * 6 : 0)] : t.dx ? [b2[0], a2[1]] : [a2[0], b2[1]]; T.curva = { a: a2, b: b2, c, k, ini, s: 0, recta, L: (Math.hypot(a2[0] - c[0], a2[1] - c[1]) + Math.hypot(b2[0] - c[0], b2[1] - c[1])) * (recta ? 1 : 0.81) }; } }
    if (T.vuelve > 0) { T.vuelve -= dt * 0.6; x = amortigua(v.pos.x, x, 2.5, dt); z = amortigua(v.pos.z, z, 2.5, dt); } const w = difAngulo(v.giro, g); v.dir = amortigua(v.dir, lim(-w * 2.4, -0.55, 0.55), 6, dt); const gn = v.giro + w * Math.min(1, dt * 9); v.w = (gn - v.giro) / Math.max(dt, 1e-3); v.giro = gn; v.pos.x = x; v.pos.z = z; v.vel.set(Math.sin(g) * v.vf, 0, Math.cos(g) * v.vf); v.rodada += (v.vf * dt) / v.esp.rueda; v.enPiso = true; v.pos.y = v.asentar(this.col, dt, dist > 75 && !(z > 200 && z < 265)); v.balanceo = amortigua(v.balanceo, lim(v.w * v.vf * 0.006, -0.06, 0.06), 5, dt);
  }
}
void THREE;
