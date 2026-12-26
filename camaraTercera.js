/** Cámara en tercera persona: órbita con el ratón, seguimiento suave, zoom y choque contra muros y cerros. */
import * as THREE from 'three';
import { config } from '../config.js';
import { amortigua, difAngulo, lim } from '../util.js';

export class CamaraTercera {
  constructor(camara, col) { this.cam = camara; this.col = col; this.foco = new THREE.Vector3(); this.dist = 4.4; this.meta = 4.4; this.zoom = 4.4; this.quieta = 0; this.fov = 58; this.alInicio(Math.PI); }
  alInicio(giro, pos = null) { this.yaw = giro; this.pitch = 0.16; if (pos) { this.foco.set(pos.x, pos.y + 1.5, pos.z); this.dist = this.meta; } }

  /** Giro con ratón o dedo, compartido por todas las cámaras. */
  girar(ent, dt, min = -0.62, max = 1.32) { const s = 0.0023 * config.sensibilidad, m = ent.dx || ent.dy; this.yaw -= ent.dx * s; this.pitch = lim(this.pitch + ent.dy * s * (config.invertirY ? -1 : 1), min, max); this.quieta = m ? 0 : this.quieta + dt; }

  /** Tercera persona manejando: detrás del vehículo, con distancia según su tamaño. */
  vehiculo(v, ent, libre, dt) {
    this.girar(ent, dt, -0.3, 1.2); this.zoomV = lim((this.zoomV ?? 1) * Math.exp(ent.rueda * 0.0011), 0.6, 2); const E = v.esp, vel = Math.hypot(v.vel.x, v.vel.z);
    if (!libre && this.quieta > (vel > 4 ? 0.9 : 1.8) && vel > 0.6) { const atras = v.vf < -1.5; const rumbo = vel > 3 && !atras ? Math.atan2(v.vel.x, v.vel.z) : v.giro, d = difAngulo(this.yaw, atras ? v.giro + Math.PI : v.giro + difAngulo(v.giro, rumbo) * 0.5); this.yaw += d * (1 - Math.exp(-(1.6 + vel * 0.11) * dt)); this.pitch = amortigua(this.pitch, 0.17, 1.6, dt); }
    const D = (E.camara + vel * 0.035) * this.zoomV, alto = v.yVis + E.H * 0.78 + 0.35; this.meta = amortigua(this.meta, D, 5, dt); this.foco.x = v.pos.x; this.foco.z = v.pos.z; this.foco.y = Math.abs(this.foco.y - alto) > 4 ? alto : amortigua(this.foco.y, alto, 9, dt);
    const cp = Math.cos(this.pitch), dx = -Math.sin(this.yaw) * cp, dy = Math.sin(this.pitch), dz = -Math.cos(this.yaw) * cp, q = Math.max(0.8, this.col.rayo(this.foco.x, this.foco.y, this.foco.z, dx, dy, dz, this.meta, 0.25)); this.dist = q < this.dist ? amortigua(this.dist, q, 22, dt) : amortigua(this.dist, q, 4, dt); if (this.dist > q + 0.5) this.dist = q + 0.5;
    this.cam.position.set(this.foco.x + dx * this.dist, this.foco.y + dy * this.dist, this.foco.z + dz * this.dist); const p = this.col.piso(this.cam.position.x, this.cam.position.z, this.foco.y, 0.1) + 0.3; if (this.cam.position.y < p) this.cam.position.y = p; this.cam.lookAt(this.foco.x, this.foco.y + 0.1, this.foco.z); this._fov(58 + lim(vel / 40, 0, 1) * 14, dt);
  }
  _fov(f, dt) { this.fov = amortigua(this.fov, f + (this.cam.aspect < 1 ? 12 : 0), 4, dt); if (Math.abs(this.cam.fov - this.fov) > 0.02) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } }

  actualizar(jug, ent, dt, libre = false) {
    this.girar(ent, dt); this.zoom = lim(this.zoom * Math.exp(ent.rueda * 0.0011), 1.7, 9); const v = Math.hypot(jug.vel.x, jug.vel.z);
    if (config.camaraAsistida && !libre && this.quieta > 0.7 && v > 0.8) { // Se acomoda detrás sin marear: no gira si caminas hacia la cámara
      const d = difAngulo(this.yaw, jug.giro); if (Math.abs(d) < 2.5) this.yaw += d * (1 - Math.exp(-1.5 * dt)); this.pitch = amortigua(this.pitch, 0.18, 1, dt);
    }
    // Seguimiento: firme en horizontal, suave en vertical (escalones y saltos)
    const y = jug.yVisual + 1.52; this.foco.x = amortigua(this.foco.x, jug.pos.x, 16, dt); this.foco.z = amortigua(this.foco.z, jug.pos.z, 16, dt); this.foco.y = amortigua(this.foco.y, y, 9, dt); if (this.foco.distanceTo(jug.pos) > 8) this.foco.set(jug.pos.x, y, jug.pos.z);
    this.meta = amortigua(this.meta, this.zoom, 10, dt);
    const cp = Math.cos(this.pitch), dx = -Math.sin(this.yaw) * cp, dy = Math.sin(this.pitch), dz = -Math.cos(this.yaw) * cp;
    // Ligero encuadre sobre el hombro derecho, solo si hay espacio
    const hx = -Math.cos(this.yaw), hz = Math.sin(this.yaw), hombro = Math.min(0.34, this.col.rayo(this.foco.x, this.foco.y, this.foco.z, hx, 0, hz, 0.7) - 0.25), k = Math.max(0, hombro), fx = this.foco.x + hx * k, fz = this.foco.z + hz * k;
    const q = Math.max(0.35, this.col.rayo(fx, this.foco.y, fz, dx, dy, dz, this.meta, 0.22)); this.dist = q < this.dist ? amortigua(this.dist, q, 28, dt) : amortigua(this.dist, q, 5, dt); if (this.dist > q + 0.5) this.dist = q + 0.5;
    this.cam.position.set(fx + dx * this.dist, this.foco.y + dy * this.dist, fz + dz * this.dist); const piso = this.col.piso(this.cam.position.x, this.cam.position.z, this.foco.y, 0.1) + 0.22; if (this.cam.position.y < piso) this.cam.position.y = piso;
    this.cam.lookAt(fx, this.foco.y + 0.04, fz); jug.malla.visible = this.cam.position.distanceTo(this.foco) > 0.75;
    this._fov(58 + lim((v - 3) / 3.2, 0, 1) * 5, dt);
  }
  /** Vista lenta desde la calle hacia las letras, el kiosko y el cerro, para la pantalla de título. */
  paseo(t) { const v = this.cam.aspect < 1, s = Math.sin(t * 0.06); this.cam.position.set(-36 + s * 2.5, 4.8 + Math.sin(t * 0.09) * 0.5, 80.5); this.cam.lookAt(v ? -38 : -52 + s * 2, v ? -25 : 4, 30); const f = v ? 74 : 52; if (this.cam.fov !== f) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } this.fov = f; }
}
