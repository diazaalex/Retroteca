/**
 * Peatones: caminan por las banquetas, esperan el semáforo o un hueco para cruzar,
 * se quitan si vienes rápido y, si los tumbas, se levantan enojados.
 */
import * as THREE from 'three';
import { crearPersonaje, geometriaPersonaje } from '../player/modelo.js';
import { Animacion } from '../player/animacion.js';
import { Semaforos } from './semaforos.js';
import { CIUDADES, suelo } from '../world/trazo.js';
import { config } from '../config.js';
import { azar, amortigua, difAngulo } from '../util.js';

const B = { bigote: false, abierta: false, q: 0.55 };
const GENTE = [
  { ...B, camisa: 0xe9a13b, cuadros: null, pantalon: 0x39424e, gorra: 0x2f5d8c, bigote: true }, { ...B, camisa: 0xc83a5a, cuadros: null, pantalon: 0x2f4466, tocado: null, melena: true, pelo: 0x2a1610, bota: 0x9a4a5a },
  { ...B, camisa: 0xf4efe2, cuadros: null, pantalon: 0x6a4a34, tocado: 'sombrero', gorra: 0xe6d3a8, bigote: true, pelo: 0x8a8580, piel: 0xa86a44 }, { ...B, camisa: 0x4aa3a0, cuadros: null, pantalon: 0xd8628e, falda: true, tocado: null, melena: true, bota: 0x3a2a22 },
  { ...B, camisa: 0x3f5f9c, cuadros: 0xd9e2ee, pantalon: 0x9a8a6a, tocado: null, pelo: 0x2a1c14, piel: 0xc98d62 }, { ...B, camisa: 0x7c4a9a, cuadros: null, pantalon: 0x2c2f38, falda: true, tocado: null, melena: true, pelo: 0x9a9690, piel: 0xb07a55 }, { ...B, camisa: 0x4f8f4a, cuadros: null, pantalon: 0x2b2d33, gorra: 0xf2efe6, piel: 0x8f5a3c },
];
const NADA = { subes: 0 }, M = 1.35;
export class Peatones {
  constructor(escena, flota) { this.escena = escena; this.f = flota; this.r = azar(77 + (Date.now() & 1023)); this.geos = GENTE.map((g) => geometriaPersonaje(g)); this.p = []; this.t = 0; this.activo = true; void NADA; }
  get cupo() { return this.activo ? Math.round({ baja: 7, media: 12, alta: 20 }[config.calidad === 'auto' || config.calidad === 'propia' ? config.gamaDetectada : config.calidad] * config.peatones) : 0; }

  _crear() { const i = this.p.length % this.geos.length, { grupo, malla, huesos } = crearPersonaje({}, this.geos[i]); grupo.rotation.order = 'YXZ'; grupo.visible = false; const s = this.r.entre(0.92, 1.04); grupo.scale.setScalar(s); this.escena.add(grupo); const p = { grupo, malla, anim: new Animacion(huesos), vivo: false, x: 0, z: 0, y: 0, giro: 0, v: 0, estado: 'camina', vx: 0, vz: 0, vy: 0, tumbo: 0, tipo: i }; p.anim.t = this.r() * 9; this.p.push(p); return p; }
  /** Esquinas de la banqueta de una manzana, en orden horario. */
  _esq(m, k) { const x0 = m.x0 + M, x1 = m.x1 - M, z0 = m.z0 + M, z1 = m.z1 - M; return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]][((k % 4) + 4) % 4]; }
  _nacer(cam, J) {
    const r = this.r, ms = CIUDADES.flatMap((c) => c.manzanas).filter((m) => Math.hypot((m.x0 + m.x1) / 2 - J.x, (m.z0 + m.z1) / 2 - J.z) < 125); if (!ms.length) return; for (let q = 0; q < 8; q++) {
      const m = r.de(ms), k = r.entero(0, 3), s = r.prob(0.5) ? 1 : -1, a = this._esq(m, k), b = this._esq(m, k + s), t = r(), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, d = Math.hypot(x - J.x, z - J.z); if (d < 22 || d > 105) continue; if (d < 60) { const e = cam.matrixWorld.elements, dx = x - cam.position.x, dz = z - cam.position.z; if ((-e[8] * dx - e[10] * dz) / Math.hypot(dx, dz) > 0.4) continue; }
      const p = this.p.find((o) => !o.vivo) ?? this._crear(); Object.assign(p, { vivo: true, x, z, y: suelo(x, z), m, k: ((k + s) % 4 + 4) % 4, s, estado: 'camina', vel: r.entre(1.05, 1.55), v: 1, tumbo: 0, espera: 0, cruza: null, pausa: 0, giro: Math.atan2(b[0] - a[0], b[1] - a[1]), des: r.entre(-0.35, 0.35) }); p.grupo.visible = true; return;
    }
  }
  /** Alguien parado esperando (pasajeros de las misiones). */
  fijo(x, z, giro) { const p = this.bajar(x, z); p.estado = 'fijo'; p.pausa = 0; p.giro = giro; return p; }
  quitar(p) { this._ocultar(p); }
  /** Una persona que se baja de su auto. */
  bajar(x, z, m) { const p = this.p.find((o) => !o.vivo) ?? this._crear(); const c = CIUDADES.flatMap((q) => q.manzanas).reduce((a, q) => { const d = Math.hypot((q.x0 + q.x1) / 2 - x, (q.z0 + q.z1) / 2 - z); return !a || d < a.d ? { d, q } : a; }, null).q; Object.assign(p, { vivo: true, x, z, y: suelo(x, z), m: m ?? c, k: 0, s: 1, estado: 'camina', vel: 3.4, v: 0, tumbo: 0, espera: 0, cruza: null, pausa: 0.6, des: 0 }); let b = 1e9; for (let i = 0; i < 4; i++) { const e = this._esq(p.m, i), d = Math.hypot(e[0] - x, e[1] - z); if (d < b) { b = d; p.k = i; } } p.grupo.visible = true; return p; }

  actualizar(dt, cam, jugador) {
    const J = jugador.pos; this.t -= dt; const vivos = this.p.filter((p) => p.vivo); if (this.t <= 0) { this.t = 0.4; if (vivos.length < this.cupo) this._nacer(cam, J); else if (vivos.length > this.cupo + 2) { const q = vivos.find((o) => o.estado !== 'fijo'); if (q) this._ocultar(q); } } this.golpeado = null;
    for (const p of vivos) { const d = Math.hypot(p.x - J.x, p.z - J.z); if (d > 135 && p.estado !== 'fijo') { this._ocultar(p); continue; } this._mover(p, dt, jugador, d); }
  }
  _ocultar(p) { p.vivo = false; p.grupo.visible = false; }
  _mover(p, dt, jugador, dist) {
    // Atropellos y sustos
    if (p.estado !== 'fijo') for (const v of this.f.v) { const vel = Math.hypot(v.vel.x, v.vel.z); if (vel < 2.5 || Math.abs(v.pos.x - p.x) > 24 || Math.abs(v.pos.z - p.z) > 24) continue; const s = Math.sin(v.giro), c = Math.cos(v.giro), dx = p.x - v.pos.x, dz = p.z - v.pos.z, f = dx * s + dz * c, l = dx * c - dz * s; if (Math.abs(f) < v.esp.L / 2 + 0.25 && Math.abs(l) < v.esp.W / 2 + 0.25 && p.estado !== 'caido') { p.estado = 'caido'; p.t = 3.4; p.vx = v.vel.x * 0.8 + c * Math.sign(l) * 1.5; p.vz = v.vel.z * 0.8 - s * Math.sign(l) * 1.5; p.vy = Math.min(5, 1.5 + vel * 0.22); p.giro = Math.atan2(-v.vel.x, -v.vel.z); if (v === jugador.vehiculo) this.golpeado = vel; } else if (v === jugador.vehiculo && p.estado === 'camina' && vel > 5 && f > 0 && f < vel * 1.3 + 3 && Math.abs(l) < 1.9) { p.estado = 'huye'; p.t = 0.9; const q = Math.sign(l) || 1; p.vx = c * q * 4.6; p.vz = -s * q * 4.6; } }
    let v = 0; if (p.estado === 'caido') { p.t -= dt; p.vy -= 14 * dt; p.y += p.vy * dt; const y = suelo(p.x, p.z); if (p.y <= y) { p.y = y; p.vy = 0; p.vx = amortigua(p.vx, 0, 4, dt); p.vz = amortigua(p.vz, 0, 4, dt); } p.x += p.vx * dt; p.z += p.vz * dt; p.tumbo = amortigua(p.tumbo, p.t > 0.8 ? 1 : 0, p.t > 0.8 ? 9 : 4, dt); if (p.t <= 0) { p.estado = 'camina'; p.vel = 3.6; } }
    else if (p.estado === 'huye') { p.t -= dt; p.x += p.vx * dt; p.z += p.vz * dt; v = 4.6; p.giro += difAngulo(p.giro, Math.atan2(p.vx, p.vz)) * Math.min(1, dt * 12); p.y = suelo(p.x, p.z); if (p.t <= 0) p.estado = 'camina'; }
    else if (p.estado === 'fijo') { p.y = suelo(p.x, p.z); p.tumbo = 0; }
    else {
      const [tx, tz] = p.cruza ?? this._esq(p.m, p.k), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (p.pausa > 0) p.pausa -= dt; else if (p.espera > 0) { p.espera -= dt; if (this._puede(p)) p.espera = 0; else if (p.espera <= 0.1) p.espera = 1; } else v = p.vel * (p.cruza ? 1.25 : 1);
      if (!jugador.vehiculo && dist < 0.95 && v) { const q = Math.atan2(p.x - jugador.pos.x, p.z - jugador.pos.z); p.x += Math.sin(q) * dt * 1.6; p.z += Math.cos(q) * dt * 1.6; v *= 0.4; }
      if (d < 0.35 + v * dt) this._llegar(p); else if (v) { const g = Math.atan2(dx, dz); p.giro += difAngulo(p.giro, g) * Math.min(1, dt * 7); p.x += (dx / d) * v * dt; p.z += (dz / d) * v * dt; } p.y = amortigua(p.y, suelo(p.x, p.z), 14, dt); p.tumbo = amortigua(p.tumbo, 0, 5, dt); if (p.vel > 1.7) p.vel = amortigua(p.vel, 1.4, 0.35, dt);
    }
    p.v = amortigua(p.v, v, 8, dt); p.grupo.position.set(p.x, p.y + p.tumbo * 0.14, p.z); p.grupo.rotation.set(-p.tumbo * 1.5, p.giro, 0); p.malla.castShadow = dist < 26; p.saltoAnim = (p.saltoAnim ?? 0) + dt; if (dist < 40 || p.saltoAnim > 0.05) { p.anim.actualizar({ vel: p.v, enPiso: p.vy <= 0 || p.estado !== 'caido', vy: p.vy, giro: 0, pisoEn: () => 0 }, p.saltoAnim); p.saltoAnim = 0; }
  }
  /** Al llegar a una esquina decide si da la vuelta o cruza la calle. */
  _llegar(p) {
    if (p.cruza) { p.cruza = null; p.m = p.sigM; p.k = p.sigK; return; } const ant = this._esq(p.m, p.k - p.s), yo = this._esq(p.m, p.k), dx = Math.sign(Math.round(yo[0] - ant[0])), dz = Math.sign(Math.round(yo[1] - ant[1])), c = p.m.ciudad, m2 = c.manzanas.find((q) => q.col === p.m.col + dx && q.fila === p.m.fila + dz);
    if (m2 && this.r.prob(0.45)) { // Cruza de frente a la siguiente manzana, por el paso peatonal
      const i = dx > 0 ? p.m.col + 1 : dx < 0 ? p.m.col : p.k === 1 || p.k === 2 ? p.m.col + 1 : p.m.col, j = dz > 0 ? p.m.fila + 1 : dz < 0 ? p.m.fila : p.k >= 2 ? p.m.fila + 1 : p.m.fila; p.nodo = this.red?.id[c.id + i + j]; p.eje = dx ? 1 : 0; p.dx = dx; p.dz = dz; const a = this._esq(m2, p.k - p.s); p.sigM = m2; p.sigK = p.k; p.cruza = a; p.ancho = Math.hypot(a[0] - yo[0], a[1] - yo[1]); p.espera = this._puede(p) ? 0 : 1; p.giro = Math.atan2(dx, dz); return;
    }
    if (this.r.prob(0.12)) p.pausa = this.r.entre(1.5, 5); p.k = ((p.k + p.s) % 4 + 4) % 4;
  }
  _puede(p) { const n = p.nodo; if (n?.semaforo) return Semaforos.resta(n, p.eje) > p.ancho / 2.2 + 0.4; return !this.f.v.some((v) => { const q = Math.abs(v.vf); if (q < 1.2) return false; const dx = p.x + (p.dx * p.ancho) / 2 - v.pos.x, dz = p.z + (p.dz * p.ancho) / 2 - v.pos.z; return Math.hypot(dx, dz) < 8 + q * 2.2 && dx * v.vel.x + dz * v.vel.z > 0; }); }
}
void THREE;
