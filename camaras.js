/** Elige y mezcla las cámaras. V cambia de perspectiva; C deja la cámara libre (no se acomoda sola). */
import * as THREE from 'three';
import { CamaraTercera } from './camaraTercera.js';
import { CamaraPrimera } from './camaraPrimera.js';

export class Camaras {
  constructor(camara, col) { this.cam = camara; this.tercera = new CamaraTercera(camara, col); this.primera = new CamaraPrimera(this.tercera); this.modo = 'tercera'; this.libre = false; this.mezcla = 1; this.pos = new THREE.Vector3(); this.rot = new THREE.Quaternion(); this.titulo = true; this.sacude = 0; }
  get yaw() { return this.tercera.yaw; }
  get enPrimera() { return this.modo === 'primera'; }
  cambiar() { this.modo = this.enPrimera ? 'tercera' : 'primera'; this.primera.y = null; this._mezclar(); return this.modo; }
  alternarLibre() { this.libre = !this.libre; return this.libre; }
  _mezclar() { this.pos.copy(this.cam.position); this.rot.copy(this.cam.quaternion); this.mezcla = 0; }
  alInicio(giro, pos) { this.tercera.alInicio(giro, pos); this.mezcla = 1; }
  /** Transición suave al subir o bajar de un vehículo. */
  transicion() { this._mezclar(); this.tercera.quieta = 0; }

  actualizar(jug, ent, dt) {
    const v = jug.vehiculo, p = this.enPrimera; if (v) (p ? this.primera : this.tercera).vehiculo(v, ent, this.libre, dt); else if (p) this.primera.aPie(jug, ent, dt); else this.tercera.actualizar(jug, ent, dt, this.libre);
    const c = this.cam; if (this.sacude > 0.001) { this.sacude *= Math.exp(-6 * dt); const s = this.sacude; c.position.x += (Math.random() - 0.5) * s; c.position.y += (Math.random() - 0.5) * s; c.position.z += (Math.random() - 0.5) * s; }
    if (this.mezcla < 1) { this.mezcla = Math.min(1, this.mezcla + dt / 0.38); const t = this.mezcla * this.mezcla * (3 - 2 * this.mezcla); _p.copy(c.position); _q.copy(c.quaternion); c.position.lerpVectors(this.pos, _p, t); c.quaternion.slerpQuaternions(this.rot, _q, t); }
    const cerca = p && this.mezcla > 0.55; jug.huesos.cabeza.scale.setScalar(cerca ? 0.001 : 1); jug.malla.visible = p || !!v || c.position.distanceTo(this.tercera.foco) > 0.75; const n = p ? 0.06 : 0.12; if (c.near !== n) { c.near = n; c.updateProjectionMatrix(); }
  }
}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion();
