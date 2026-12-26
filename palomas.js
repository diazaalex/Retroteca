/** Palomas de la plaza: picotean, caminan y levantan el vuelo cuando te acercas. */
import * as THREE from 'three';
import { paloma } from './modelos.js';
import { suelo } from './trazo.js';
import { azar, TAU, amortigua } from '../util.js';

export class Palomas {
  constructor(escena, mat, grupos) {
    const r = this.r = azar(81); this.aves = [];
    for (const [x, z] of grupos) for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r.entre(0.5, 3.6), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; this.aves.push({ hx: px, hz: pz, x: px, z: pz, y: suelo(px, pz), g: r() * TAU, f: r() * 9, vuelo: 0, vx: 0, vy: 0, vz: 0 }); }
    this.malla = new THREE.InstancedMesh(paloma(), mat, this.aves.length); this.malla.frustumCulled = false; this.malla.castShadow = true; this.malla.name = 'palomas'; escena.add(this.malla); this.o = new THREE.Object3D();
  }
  actualizar(j, dt, t) {
    const o = this.o, r = this.r;
    this.aves.forEach((a, i) => {
      const d = Math.hypot(a.x - j.x, a.z - j.z); o.rotation.set(0, a.g, 0); o.scale.set(1.5, 1.5, 1.5);
      if (a.vuelo <= 0 && d < 3.2 && Math.abs(a.y - j.y) < 3) { a.vuelo = r.entre(5, 9); const g = Math.atan2(a.x - j.x, a.z - j.z) + r.entre(-0.7, 0.7); a.g = g; a.vx = Math.sin(g) * r.entre(3.5, 5.5); a.vz = Math.cos(g) * r.entre(3.5, 5.5); a.vy = r.entre(3, 4.5); }
      if (a.vuelo > 0) {
        a.vuelo -= dt; const piso = suelo(a.x, a.z);
        if (a.vuelo < 3) { a.vx = amortigua(a.vx, (a.hx - a.x) * 0.9, 3, dt); a.vz = amortigua(a.vz, (a.hz - a.z) * 0.9, 3, dt); a.vy = amortigua(a.vy, (piso - a.y) * 1.1, 3, dt); if (Math.hypot(a.hx - a.x, a.hz - a.z) > 1) a.vuelo = Math.max(a.vuelo, 0.4); if (a.vuelo <= 0.02 && a.y > piso + 0.08) a.vuelo = 0.1; } else a.vy = amortigua(a.vy, 0.4, 1, dt);
        a.x += a.vx * dt; a.y = Math.max(piso, a.y + a.vy * dt); a.z += a.vz * dt; if (Math.hypot(a.vx, a.vz) > 0.3) a.g = Math.atan2(a.vx, a.vz);
        o.rotation.set(0, a.g, Math.sin(t * 26 + a.f) * 0.5); o.scale.set(1.5 + Math.abs(Math.sin(t * 26 + a.f)) * 3.4, 1.5, 1.5);
      } else { a.y = suelo(a.x, a.z); const q = Math.sin(t * 0.7 + a.f * 3); if (q > 0.55) { a.x += Math.sin(a.g) * 0.25 * dt; a.z += Math.cos(a.g) * 0.25 * dt; if (Math.hypot(a.x - a.hx, a.z - a.hz) > 1.6) a.g = Math.atan2(a.hx - a.x, a.hz - a.z); } o.rotation.set(q < -0.1 ? Math.max(0, Math.sin(t * 7 + a.f)) * 0.5 : 0, a.g, 0); }
      o.position.set(a.x, a.y, a.z); o.updateMatrix(); this.malla.setMatrixAt(i, o.matrix);
    });
    this.malla.instanceMatrix.needsUpdate = true;
  }
}
