/**
 * Objetos repetidos (árboles, postes, bancas, tinacos...) dibujados por instanciación
 * con nivel de detalle: un modelo completo de cerca, uno simple de lejos y nada
 * más allá de su distancia máxima. Cada tipo cuesta como mucho dos llamadas de dibujo.
 */
import * as THREE from 'three';

import { suelo } from './trazo.js';

/** Puntos de luz de cada poste: [x, y, z, radio del charco de luz]. */
const LUCES = { farola: [[0, 3.56, 0, 4], [-0.55, 3.46, 0, 0], [0.55, 3.46, 0, 0]], poste: [[0, 7.14, 1.55, 6.5]], luminaria: [[2.1, 8.38, 0, 7.5], [-2.1, 8.38, 0, 7.5]] };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export class Instancias {
  constructor(escena) { this.escena = escena; this.tipos = new Map(); this.ultimo = new THREE.Vector3(1e9, 0, 0); this.sucio = true; }

  /** def = { cerca, lejos, material, dCerca, dMax, sombra } */
  registrar(nombre, def) { this.tipos.set(nombre, { ...def, datos: [], mc: null, ml: null }); }

  poner(nombre, x, y, z, ry = 0, s = 1, tinte = null) {
    const t = this.tipos.get(nombre); if (!t) throw new Error('Objeto desconocido: ' + nombre);
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.setScalar(s));
    t.datos.push({ x, z, m: _m.toArray(), c: tinte === null ? null : _c.setHex(tinte).toArray() });
    this.sucio = true; const L = LUCES[nombre]; if (L && this.tipos.has('foco')) for (const [lx, ly, lz, r] of L) { const px = x + (lx * Math.cos(ry) + lz * Math.sin(ry)) * s, pz = z + (lz * Math.cos(ry) - lx * Math.sin(ry)) * s; this.poner('foco', px, y + ly * s, pz, 0, r > 4 ? 1.5 : 1); if (lx === 0 || nombre === 'luminaria') { const h = suelo(px, pz); if (Math.abs(h - suelo(px + 2, pz)) + Math.abs(h - suelo(px, pz + 2)) < 0.3) this.poner('charco', px, Math.max(h, nombre === 'farola' ? y : h) + 0.03, pz, 0, r); } }
  }

  _malla(t, g, n, sombra) {
    const m = new THREE.InstancedMesh(g, t.material, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = true; m.count = 0;
    if (t.datos.some((d) => d.c)) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    this.escena.add(m); return m;
  }
  _preparar() {
    for (const [nombre, t] of this.tipos) {
      if (!t.datos.length || (t.mc && t.mc.instanceMatrix.count >= t.datos.length)) continue;
      for (const m of [t.mc, t.ml]) if (m) { this.escena.remove(m); m.dispose(); }
      const cap = t.datos.length + 16;
      t.mc = this._malla(t, t.cerca, cap, t.sombra !== false); t.ml = t.lejos ? this._malla(t, t.lejos, cap, false) : null;
      t.mc.name = nombre;
    }
  }
  /** Reparte cada objeto en cerca / lejos / nada según la distancia a la cámara. */
  actualizar(pos, detalle, distancia) {
    if (!this.sucio && pos.distanceToSquared(this.ultimo) < 9 && detalle === this.det && distancia === this.dis) return;
    this._preparar(); this.sucio = false; this.ultimo.copy(pos); this.det = detalle; this.dis = distancia;
    for (const t of this.tipos.values()) {
      if (!t.mc) continue;
      const a = (t.dCerca * detalle) ** 2, b = Math.min((t.dMax ?? 1e4) * detalle, distancia) ** 2; let i = 0, j = 0;
      for (const d of t.datos) {
        const q = (d.x - pos.x) ** 2 + (d.z - pos.z) ** 2; if (q > b) continue;
        const cerca = q < a || !t.ml, m = cerca ? t.mc : t.ml, k = cerca ? i++ : j++;
        m.instanceMatrix.array.set(d.m, k * 16); if (m.instanceColor && d.c) m.instanceColor.array.set(d.c, k * 3);
      }
      for (const [m, n] of [[t.mc, i], [t.ml, j]]) if (m) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    }
  }
}
