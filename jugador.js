/** Control del personaje: caminar, correr, saltar, girar, subir banquetas y escalones, chocar con muros. */
import * as THREE from 'three';
import { crearPersonaje } from './modelo.js';
import { Animacion } from './animacion.js';
import { LIMITES } from '../world/trazo.js';
import { amortigua, difAngulo, lim } from '../util.js';

const CAMINA = 2.1, CORRE = 6.1, SALTO = 5.3, GRAVEDAD = 14.5, RADIO = 0.3, ALTO = 1.78, ESCALON = 0.36;
export const INICIO = { x: -37.6, z: 61.5, giro: Math.PI };

export class Jugador {
  constructor(escena, col) {
    this.col = col; const { grupo, malla, huesos } = crearPersonaje(); this.grupo = grupo; this.malla = malla; this.huesos = huesos; this.anim = new Animacion(huesos); grupo.rotation.order = 'YXZ'; escena.add(grupo);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.vida = 100; this.reaparecer();
  }
  reaparecer(x = INICIO.x, z = INICIO.z, giro = INICIO.giro) { this.pos.set(x, 0, z); this.pos.y = this.col.piso(x, z, this.col.suelo(x, z) + 1.2); this.vel.set(0, 0, 0); this.giro = giro; this.yVisual = this.pos.y; this.enPiso = true; this.coyote = 0; this.pideSalto = 0; this.vGiro = 0; this.distancia = 0; this.saltos = 0; this.caido = 0; this.tumbo = 0; this.vehiculo = null; this.entrando = 0; this.carga = false; this.altoCaida = this.pos.y; }

  /** ent = { x, y (−1..1), correr, saltar, primera }; yaw = hacia dónde mira la cámara */
  actualizar(ent, yaw, dt) {
    if (this.vehiculo) return this._manejando(dt);
    if (this.caido > 0) { this.caido -= dt; ent = NADA; } if (ent.saltar) this.pideSalto = 0.14;
    const n = Math.max(1, Math.ceil(dt / (1 / 90))); for (let i = 0; i < n; i++) this._paso(ent, yaw, dt / n);
    // El cuerpo sube suave aunque el pie suba de golpe un escalón
    this.yVisual = this.enPiso ? amortigua(this.yVisual, this.pos.y, 16, dt) : (Math.abs(this.yVisual - this.pos.y) > 0.02 ? amortigua(this.yVisual, this.pos.y, 30, dt) : this.pos.y); if (Math.abs(this.yVisual - this.pos.y) > 0.6) this.yVisual = this.pos.y;
    this.tumbo = amortigua(this.tumbo, this.caido > 0.7 ? 1 : 0, this.caido > 0.7 ? 9 : 4, dt); const t = this.tumbo;
    this.grupo.position.set(this.pos.x, this.yVisual + t * 0.14, this.pos.z); this.grupo.rotation.set(-t * 1.5, this.giro, 0); const s = Math.sin(this.giro), c = Math.cos(this.giro), v = Math.hypot(this.vel.x, this.vel.z), al = this.vel.x * s + this.vel.z * c, la = this.vel.x * c - this.vel.z * s;
    // En primera persona el cuerpo mira al frente y las piernas se acomodan hacia donde caminas
    const sentido = al < -0.3 ? -1 : 1, desvio = ent.primera && v > 0.4 ? lim(Math.atan2(la * sentido, Math.max(0.2, Math.abs(al))), -1.1, 1.1) : 0;
    this.anim.actualizar({ vel: t > 0.3 ? 0 : v, sentido, desvio, enPiso: this.enPiso, vy: this.vel.y, giro: this.vGiro, pisoEn: (l, f) => (t > 0.1 ? 0 : this.col.piso(this.pos.x + s * f + c * l, this.pos.z + c * f - s * l, this.pos.y + 0.45, 0.02) - this.yVisual) }, dt); if (this.carga) this.anim.cargando();
  }
  /** Sentado en un vehículo: el cuerpo viaja pegado al asiento. */
  _manejando(dt) {
    const v = this.vehiculo, [x, y, z] = v.esp.asiento, moto = !!v.esp.dos; this.entrando = Math.min(1, this.entrando + dt * 3.2); const t = this.entrando * this.entrando * (3 - 2 * this.entrando);
    this.anim.sentado(v.dir / 0.5, moto, dt); v.punto(x, y - 0.95 + (moto ? 0.06 : 0.02), z + (moto ? 0.0 : -0.02), _p); if (t < 1) this.grupo.position.lerpVectors(this.desde, _p, t); else this.grupo.position.copy(_p);
    this.grupo.quaternion.copy(v.quat); this.pos.set(v.pos.x, v.pos.y, v.pos.z); this.yVisual = v.yVis; this.vel.copy(v.vel); this.giro = v.giro;
  }
  subir(v) { this.desde = this.grupo.position.clone(); this.vehiculo = v; this.entrando = 0; this.caido = 0; this.tumbo = 0; }
  /** Baja por el lado libre; devuelve false si no hay espacio. */
  bajar() {
    const v = this.vehiculo, w = v.esp.W / 2 + 0.55, p = { x: 0, y: 0, z: 0 }, ops = [[w, v.esp.asiento[2]], [-w, v.esp.asiento[2]], [w, -1], [-w, -1], [0, -v.esp.L / 2 - 0.6], [0, v.esp.L / 2 + 0.6]];
    for (const [x, z] of ops) { const q = v.punto(x, 0, z, _p); p.x = q.x; p.z = q.z; p.y = this.col.piso(p.x, p.z, v.pos.y + 0.7, 0.1); const a = p.x, b = p.z; if (Math.abs(p.y - v.pos.y) > 1.6) continue; this.col.resolver(p, RADIO, ALTO, ESCALON); if (Math.hypot(p.x - a, p.z - b) > 0.35) continue; this.vehiculo = null; this.pos.set(p.x, p.y, p.z); this.yVisual = p.y; this.vel.copy(v.vel).multiplyScalar(0.3); this.vel.y = 0; this.enPiso = true; this.giro = v.giro + (x > 0 ? 0.4 : -0.4); this.altoCaida = p.y; return true; }
    return false;
  }
  /** Lo tiran al piso (atropellado o al volar de la moto). */
  tumbar(vx, vz, fuerza) { if (this.caido > 0) return; this.caido = lim(1.3 + fuerza * 0.12, 1.5, 3); this.vel.set(vx, Math.min(4.5, 1.5 + fuerza * 0.2), vz); this.enPiso = false; this.giro = Math.atan2(-vx, -vz); this.dano?.(fuerza * 2.2); }

  _paso(ent, yaw, dt) {
    const p = this.pos, v = this.vel, mag = Math.min(1, Math.hypot(ent.x, ent.y)); let ox = 0, oz = 0;
    if (mag > 0.08) {
      const meta = Math.atan2(ent.x, ent.y), g = yaw - meta, primera = ent.primera, atras = primera && ent.y < -0.2 ? 0.7 : 1, vel = (ent.correr && !this.carga ? CORRE : CAMINA) * (ent.correr ? 1 : Math.max(0.5, mag)) * atras;
      const d = difAngulo(this.giro, primera ? yaw : g), antes = this.giro; this.giro += d * (1 - Math.exp(-(this.enPiso ? 11 : 4) * dt)); this.vGiro = amortigua(this.vGiro, difAngulo(antes, this.giro) / dt, 10, dt);
      // En una vuelta cerrada baja el paso, como lo haría una persona
      const k = primera ? vel : vel * lim(1.25 - Math.abs(d) * 0.55, 0.35, 1); ox = Math.sin(g) * k; oz = Math.cos(g) * k;
    } else { this.vGiro = amortigua(this.vGiro, 0, 10, dt); if (ent.primera) this.giro += difAngulo(this.giro, yaw) * (1 - Math.exp(-14 * dt)); }
    const k = this.caido > 0 ? (this.enPiso ? 5 : 0.3) : this.enPiso ? (mag > 0.08 ? 9 : 12) : 2.2; v.x = amortigua(v.x, ox, k, dt); v.z = amortigua(v.z, oz, k, dt);

    this.pideSalto -= dt; this.coyote = this.enPiso ? 0.1 : this.coyote - dt;
    if (this.pideSalto > 0 && this.coyote > 0) { v.y = SALTO; this.enPiso = false; this.coyote = 0; this.pideSalto = 0; this.saltos++; }

    const x0 = p.x, z0 = p.z; p.x += v.x * dt; p.z += v.z * dt;
    if (this.col.resolver(p, RADIO, ALTO, this.enPiso ? ESCALON : 0.12)) { const vx = (p.x - x0) / dt, vz = (p.z - z0) / dt; if (vx * vx + vz * vz < v.x * v.x + v.z * v.z) { v.x = amortigua(v.x, vx, 30, dt); v.z = amortigua(v.z, vz, 30, dt); } }
    p.x = lim(p.x, LIMITES.x0, LIMITES.x1); p.z = lim(p.z, LIMITES.z0, LIMITES.z1); this.distancia += Math.hypot(p.x - x0, p.z - z0);

    if (this.enPiso) {
      const y = this.col.piso(p.x, p.z, p.y + ESCALON, 0.12);
      if (p.y - y > 0.45) { this.enPiso = false; v.y = 0; this.altoCaida = p.y; } else { p.y = y; v.y = 0; }
    }
    if (!this.enPiso) {
      v.y = Math.max(-30, v.y - GRAVEDAD * dt); const antes = p.y; p.y += v.y * dt;
      if (v.y > 0) { const t = this.col.techo(p.x, p.z, antes + ALTO - 0.05); if (p.y + ALTO > t) { p.y = t - ALTO; v.y = 0; } }
      const y = this.col.piso(p.x, p.z, Math.max(antes, p.y) + 0.12, 0.12);
      if (p.y <= y && v.y <= 0) { this.anim.aterrizar(-v.y); if (v.y < -11.5) { this.dano?.((-v.y - 11) * 6); if (v.y < -14) this.caido = 1.8; } p.y = y; v.y = 0; this.enPiso = true; }
    }
  }
}
const _p = new THREE.Vector3(), NADA = { x: 0, y: 0 };
