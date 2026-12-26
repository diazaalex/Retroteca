/** Cámara en primera persona: a pie sale de los ojos; manejando, del asiento del conductor. */
import * as THREE from 'three';
import { amortigua, difAngulo, lim } from '../util.js';

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _z = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
export class CamaraPrimera {
  constructor(tercera) { this.t = tercera; this.cam = tercera.cam; this.y = null; this.fase = 0; this.golpe = 0; }
  aPie(jug, ent, dt) {
    const t = this.t, c = this.cam; t.girar(ent, dt, -1.35, 1.3); const v = Math.hypot(jug.vel.x, jug.vel.z), alto = jug.yVisual + 1.64 - jug.tumbo * 1.35; this.y = this.y === null || Math.abs(this.y - alto) > 1.5 ? alto : amortigua(this.y, alto, 18, dt);
    this.fase = jug.anim.fase; const b = jug.enPiso ? lim(v / 6, 0, 1) : 0, sube = Math.cos(this.fase * Math.PI * 4) * 0.028 * b, lado = Math.sin(this.fase * Math.PI * 2) * 0.02 * b, s = Math.sin(t.yaw), k = Math.cos(t.yaw);
    c.position.set(jug.pos.x + s * 0.13 + k * lado, this.y + sube, jug.pos.z + k * 0.13 - s * lado); _e.set(-t.pitch, t.yaw, lado * 0.15 - jug.tumbo * 0.6, 'YXZ'); c.quaternion.setFromEuler(_e).multiply(_z); t._fov(68 + lim((v - 3) / 3.2, 0, 1) * 5, dt);
  }
  vehiculo(v, ent, libre, dt) {
    const t = this.t, c = this.cam, moto = v.esp.dos; t.girar(ent, dt, -0.7, 0.8); let d = difAngulo(v.giro, t.yaw); if (!libre && t.quieta > 1 && Math.abs(v.vf) > 1) { d = amortigua(d, 0, 3.2, dt); t.pitch = amortigua(t.pitch, moto ? 0.06 : 0.11, 2.5, dt); } d = lim(d, -2.5, 2.5); t.yaw = v.giro + d;
    const [x, y, z] = v.esp.asiento; v.punto(x, y + (moto ? 0.74 : 0.69), z + (moto ? 0.2 : -0.06), _v); c.position.copy(_v); _e.set(-t.pitch, d, 0, 'YXZ'); _q.setFromEuler(_e); c.quaternion.copy(v.quat).multiply(_q).multiply(_z); t._fov(70 + lim(Math.abs(v.vf) / 40, 0, 1) * 10, dt); t.foco.set(v.pos.x, v.yVis + 1.5, v.pos.z);
  }
}
