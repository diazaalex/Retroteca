/** Semáforos de dos fases (norte-sur y este-oeste) con ámbar y todo-rojo. */
import * as THREE from 'three';
import { Constructor } from '../world/constructor.js';
import { suelo } from '../world/trazo.js';

const CICLO = 28, APAGADO = [0.05, 0.05, 0.05], LUZ = [[1.7, 0.12, 0.08], [1.7, 0.95, 0.1], [0.12, 1.5, 0.4]];
export class Semaforos {
  constructor(escena, red, mat, col) {
    this.nodos = red.nodos.filter((n) => n.semaforo); const c = new Constructor(); c.cilindro('l', 0, 0, 0, 0.11, 0.08, 5.6, 8, 0x3d4a3f); c.cilindro('l', 0, 0, 0, 0.18, 0.16, 0.4, 8, 0x2b352d); c.barra('l', [0, 5.4, 0], [3.4, 5.6, 0], 0.055, 0x3d4a3f, 6); for (const [x, y] of [[3.2, 4.72], [0, 2.7]]) { c.caja('l', x - 0.17, y, 0.02, x + 0.17, y + 1.02, 0.3, 0x15171a, { sin: '' }); for (let i = 0; i < 3; i++) c.caja('l', x - 0.15, y + 0.28 + i * 0.33, 0.3, x + 0.15, y + 0.31 + i * 0.33, 0.46, 0x0d0f10, { sin: '' }); }
    const n = this.nodos.length * 4; this.postes = new THREE.InstancedMesh(c.capas.get('l').geometria(), mat.liso, n); this.postes.castShadow = true; this.postes.frustumCulled = false; this.luces = new THREE.InstancedMesh(new THREE.CircleGeometry(0.115, 14), new THREE.MeshBasicMaterial({ toneMapped: false }), n * 6); this.luces.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 18), 3); this.luces.frustumCulled = false; this.lista = []; const o = new THREE.Object3D(), p = new THREE.Object3D(); p.add(o); let k = 0;
    // Uno por cada sentido, en la esquina de enfrente a la derecha, mirando a quien llega
    for (const nd of this.nodos) for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const w = dx ? nd.az : nd.ax, a = dx ? nd.ax : nd.az, x = nd.x + dx * (a + 0.9) - dz * (w + 0.8), z = nd.z + dz * (a + 0.9) + dx * (w + 0.8), y = suelo(x, z); p.position.set(x, y, z); p.rotation.y = Math.atan2(-dx, -dz); p.updateMatrixWorld(true); this.postes.setMatrixAt(k, p.matrixWorld); col.cilindro(x, z, 0.14, y, y + 5.6); [[3.2, 4.72], [0, 2.7]].forEach(([lx, ly], h) => { for (let i = 0; i < 3; i++) { o.position.set(lx, ly + 0.85 - i * 0.33, 0.305); o.updateMatrixWorld(true); this.luces.setMatrixAt(k * 6 + h * 3 + i, o.matrixWorld); } }); this.lista.push([nd, dx ? 1 : 0]); k++; }
    escena.add(this.postes, this.luces); this.nodos.forEach((nd, i) => { nd.semaforo.t = (i * 9.5) % CICLO; }); this.t = 0;
  }
  /** Color para un sentido: 0 rojo, 1 ámbar, 2 verde. eje 0 = norte-sur, 1 = este-oeste. */
  static color(nd, eje) { const t = (nd.semaforo.t + (eje ? CICLO / 2 : 0)) % CICLO; return t < 10.5 ? 2 : t < 12.7 ? 1 : 0; }
  /** Segundos de verde que quedan (para que un peatón decida si cruza). */
  static resta(nd, eje) { const t = (nd.semaforo.t + (eje ? CICLO / 2 : 0)) % CICLO; return Math.max(0, 10.5 - t); }
  actualizar(dt, p) {
    for (const nd of this.nodos) nd.semaforo.t = (nd.semaforo.t + dt) % CICLO; this.t -= dt; if (this.t > 0) return; this.t = 0.15; const c = this.luces.instanceColor.array; this.lista.forEach(([nd, eje], k) => { const q = Semaforos.color(nd, eje); for (let h = 0; h < 2; h++) for (let i = 0; i < 3; i++) { const v = (i === 0 && q === 0) || (i === 1 && q === 1) || (i === 2 && q === 2) ? LUZ[i] : APAGADO; c.set(v, (k * 6 + h * 3 + i) * 3); } }); this.luces.instanceColor.needsUpdate = true; void p;
  }
}
