/**
 * Todos los vehículos del mundo: choques entre ellos, atropellos, polvo y dibujo instanciado.
 * Sin importar cuántos haya, cada tipo cuesta unas cuantas llamadas de dibujo.
 */
import * as THREE from 'three';
import { TIPOS } from './especificaciones.js';
import { crearBusto, crearCarroceria, crearRueda, crearTablero } from './modelos.js';
import { Vehiculo, chocarVehiculos } from './vehiculo.js';
import { pavimentado } from '../world/trazo.js';
import { config } from '../config.js';
import { lim } from '../util.js';

const MAX = 48, QUIETO = { acel: 0, dir: 0, freno: true }, SOLTAR = { acel: 0, dir: 0, freno: false }, _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _esf = new THREE.Sphere(), _fr = new THREE.Frustum(), POLVO = [0.62, 0.45, 0.28], HUMO = [0.7, 0.7, 0.72];

export class Flota {
  constructor(escena, col, mat, particulas) {
    this.escena = escena; this.col = col; this.v = []; this.par = particulas; this.noche = 0; this.mojado = 0; const env = mat.vidrio.envMap;
    this.mats = { pintura: new THREE.MeshPhongMaterial({ vertexColors: true, envMap: env, combine: THREE.MixOperation, reflectivity: 0.16, shininess: 70, specular: 0x555555, side: THREE.DoubleSide }), resto: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), vidrio: new THREE.MeshLambertMaterial({ color: 0x2a3b44, envMap: env, combine: THREE.MixOperation, reflectivity: 0.4, transparent: true, opacity: 0.46, depthWrite: false, side: THREE.DoubleSide }), faros: new THREE.MeshBasicMaterial({ color: 0xffffff }), calaveras: new THREE.MeshBasicMaterial({ color: 0xffffff }), goma: new THREE.MeshLambertMaterial({ vertexColors: true }), rin: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x888888 }) };
    this.mallas = {}; for (const [k, e] of Object.entries(TIPOS)) this.mallas[k] = [true, false].map((fino) => Object.fromEntries(Object.entries(crearCarroceria(e, fino)).map(([p, g]) => [p, this._inst(g, this.mats[p], MAX, fino && (p === 'pintura' || p === 'resto'), k + '-' + p)])));
    const r = crearRueda(); this.goma = this._inst(r.goma, this.mats.goma, MAX * 4, true, 'gomas'); this.rin = this._inst(r.rin, this.mats.rin, MAX * 4, false, 'rines'); this.busto = this._inst(crearBusto(), this.mats.resto, MAX, false, 'conductores');
    // Luz de los faros sobre el piso, solo de noche
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'), q = g.createRadialGradient(32, 100, 4, 32, 78, 62); q.addColorStop(0, 'rgba(255,238,200,.95)'); q.addColorStop(0.5, 'rgba(255,230,180,.32)'); q.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 128);
    this.haz = this._inst(new THREE.PlaneGeometry(7, 15).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.06, 8.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), MAX, false, 'faros-piso'); this.tab = crearTablero(this.mats.resto); escena.add(this.tab.g);
  }
  _inst(g, m, n, sombra, nombre) { const i = new THREE.InstancedMesh(g, m, n); i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage); i.frustumCulled = false; i.castShadow = sombra; i.receiveShadow = !!sombra; i.count = 0; i.visible = false; i.name = nombre; this.escena.add(i); return i; }

  crear(tipo, x, z, giro, color, op = {}) { const v = Object.assign(new Vehiculo(tipo, x, z, giro, color), op); v.colocar(this.col); this.v.push(v); return v; }
  quitar(v) { const i = this.v.indexOf(v); if (i >= 0) this.v.splice(i, 1); }
  /** Vehículo más cercano al que se puede subir. */
  cercano(p, max = 2.1) { let m = null, d = max; for (const v of this.v) { if (v.bloqueado || Math.abs(v.pos.y - p.y) > 1.8 || (v.modo === 'ia' && Math.abs(v.vf) > 3)) continue; const s = Math.sin(v.giro), c = Math.cos(v.giro), dx = p.x - v.pos.x, dz = p.z - v.pos.z, f = lim(dx * s + dz * c, -v.esp.L / 2, v.esp.L / 2), q = Math.hypot(dx - s * f, dz - c * f) - v.esp.W / 2; if (q < d) { d = q; m = v; } } return m; }

  actualizar(dt, jugador, ctrl) {
    const J = jugador.pos; this.choque = 0; for (const v of this.v) {
      v.golpe = 0; if (v.modo === 'ia') continue; const mio = v === jugador.vehiculo; if (v.modo === 'quieto' && !mio) continue; const d2 = (v.pos.x - J.x) ** 2 + (v.pos.z - J.z) ** 2; if (d2 > 260 ** 2) { v.modo = 'quieto'; continue; }
      v.fisica(dt, mio ? ctrl : v.modo === 'suelto' && v.sinFreno ? SOLTAR : QUIETO, this.col, this.mojado); if (mio) v.gastar(dt, ctrl.acel); else { v.reposo = Math.hypot(v.vel.x, v.vel.z) < 0.15 && v.enPiso ? (v.reposo ?? 0) + dt : 0; if (v.reposo > 0.6) { v.modo = v.trafico ? 'suelto' : 'quieto'; } } this._efectos(v, dt);
    }
    for (let i = 0; i < this.v.length; i++) { const a = this.v[i]; for (let k = i + 1; k < this.v.length; k++) { const b = this.v[k]; if (a.modo === 'quieto' && b.modo === 'quieto') continue; if (a.modo === 'ia' && b.modo === 'ia') continue; const f = chocarVehiculos(a, b); if (f > 0) for (const [x, y] of [[a, b], [b, a]]) if (x.modo === 'quieto' || (x.modo === 'ia' && f > 1.5)) { x.modo = 'suelto'; x.reposo = 0; x.chocadoPor = y === jugador.vehiculo ? 'jugador' : 'otro'; } } }
    const mv = jugador.vehiculo; if (mv && mv.golpe > 1.2) this.choque = mv.golpe; if (!mv) this._atropellos(jugador);
  }
  _atropellos(j) {
    const p = j.pos; for (const v of this.v) { if (p.y > v.pos.y + v.esp.H * 0.85 || p.y + 1.7 < v.pos.y || Math.hypot(v.pos.x - p.x, v.pos.z - p.z) > v.alcance + 0.6) continue; const s = Math.sin(v.giro), c = Math.cos(v.giro); for (const d of v.circulos) { const x = p.x - v.pos.x - s * d, z = p.z - v.pos.z - c * d, r = v.radio + 0.27, q = Math.hypot(x, z); if (q >= r || q < 1e-4) continue; const nx = x / q, nz = z / q; p.x += nx * (r - q); p.z += nz * (r - q); const vn = (v.vel.x - j.vel.x) * nx + (v.vel.z - j.vel.z) * nz; if (vn > 3.4) { j.tumbar(v.vel.x * 0.75 + nx * 2, v.vel.z * 0.75 + nz * 2, vn); this.atropello = vn; } else { const jn = j.vel.x * nx + j.vel.z * nz; if (jn < 0) { j.vel.x -= nx * jn; j.vel.z -= nz * jn; } } } }
  }
  _efectos(v, dt) {
    const vel = Math.abs(v.vf); if (!v.enPiso) return; const firme = pavimentado(v.pos.x, v.pos.z); v.tEf = (v.tEf ?? 0) - dt; const zt = v.ejes[1], x = v.esp.via; if (v.derrape > 0.4) { v.rastro = (v.rastro ?? 0) + Math.hypot(v.vel.x, v.vel.z) * dt; if (firme && v.rastro > 0.4) { v.rastro = 0; for (const s of x ? [-x, x] : [0]) { const q = v.punto(s, 0, zt, _p); this.par.marca(q.x, v.pos.y, q.z, Math.atan2(v.vel.x, v.vel.z), v.pend); } } }
    if (v.tEf > 0) return; if (!firme && vel > 5 && !this.mojado) { v.tEf = 0.05; const q = v.punto((Math.random() - 0.5) * 2 * x, 0.15, zt - 0.3, _p); this.par.emitir(q.x, q.y, q.z, v.vel.x * 0.2 + Math.random() - 0.5, 0.8 + Math.random(), v.vel.z * 0.2 + Math.random() - 0.5, 0.7, 1.5, POLVO, lim(vel / 26, 0.12, 0.5)); } else if (v.derrape > 1.2) { v.tEf = 0.04; const q = v.punto(Math.random() < 0.5 ? x : -x, 0.12, zt, _p); this.par.emitir(q.x, q.y, q.z, Math.random() - 0.5, 0.7, Math.random() - 0.5, 0.45, 0.9, HUMO, lim(v.derrape * 0.08, 0.1, 0.42)); } else if (v.dano > 65) { v.tEf = 0.09; const q = v.punto(0, v.esp.H * 0.6, v.esp.L * 0.38, _p); this.par.emitir(q.x, q.y, q.z, v.vel.x * 0.5, 1.3, v.vel.z * 0.5, 0.4, 1.3, [0.2, 0.2, 0.22], (v.dano - 55) * 0.012); }
  }

  dibujar(cam, jugador, primera) {
    const cuenta = new Map(), pon = (im, m, col) => { const n = cuenta.get(im) ?? 0; if (n >= im.instanceMatrix.count) return; m.toArray(im.instanceMatrix.array, n * 16); if (col) col.toArray(im.instanceColor.array, n * 3); cuenta.set(im, n + 1); };
    _fr.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const lejos = Math.min(config.distancia, 300), cerca = 34 * config.detalle, nb = this.noche;
    for (const v of this.v) {
      const mio = v === jugador.vehiculo, d = Math.hypot(v.pos.x - cam.position.x, v.pos.z - cam.position.z); if (!mio && d > lejos) continue; _esf.center.set(v.pos.x, v.pos.y + 1, v.pos.z); _esf.radius = v.esp.L * 0.62 + (d < 25 ? 5 : 0); if (!mio && !_fr.intersectsSphere(_esf)) continue; if (v.modo === 'quieto' || v.modo === 'ia') v.matriz();
      const p = this.mallas[v.tipo][mio || d < cerca ? 0 : 1]; pon(p.pintura, v.mat, _c.setHex(v.color)); pon(p.resto, v.mat, _c.setRGB(1, 1, 1)); if (p.vidrio && !(mio && primera)) pon(p.vidrio, v.mat, _c.setScalar(v.polarizado ? 0.18 : 1)); const luces = nb > 0.3 && (v.modo !== 'quieto'), F = luces ? 1.5 : 0.62, T = v.freno && v.modo !== 'quieto' ? 1.35 : luces ? 0.55 : 0.28; if (p.faros) pon(p.faros, v.mat, _c.setRGB(F, F * 0.95, F * 0.82)); if (p.calaveras) pon(p.calaveras, v.mat, _c.setRGB(T, T * 0.06, T * 0.05)); if (luces && d < 90) pon(this.haz, v.mat, _c.setScalar(0.38 * nb));
      const r = v.esp.rueda, w = v.esp.gomaW; v.ejes.forEach((z, i) => { for (const x of v.esp.via ? [v.esp.via, -v.esp.via] : [0]) { _e.set(v.rodada, i ? 0 : -v.dir, 0, 'YXZ'); _l.compose(_p.set(x, r - (v.cabeceo * z + (v.esp.dos ? 0 : v.balanceo * x)), z), _q.setFromEuler(_e), _s.set(w, r, r)); _m.multiplyMatrices(v.mat, _l); pon(this.goma, _m, null); if (d < 110) pon(this.rin, _m, _c.setHex(v.rin)); } });
      if (v.conductor && !mio && d < 80 && !v.esp.dos) { const [x, y, z] = v.esp.asiento; _l.makeTranslation(x, y - 0.02, z - 0.06); _m.multiplyMatrices(v.mat, _l); pon(this.busto, _m, _c.setHex(v.conductor)); }
    }
    for (const im of this._todas()) { const n = cuenta.get(im) ?? 0; im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } } this._tablero(jugador.vehiculo, primera);
  }
  _todas() { return this.todas ??= [...Object.values(this.mallas).flatMap((a) => a.flatMap((p) => Object.values(p))), this.goma, this.rin, this.busto, this.haz]; }
  /** Volante y reloj digital del tablero en la vista interior. */
  _tablero(v, primera) {
    const t = this.tab; t.g.visible = !!v; if (!v) return; const [x, y, z] = v.esp.asiento; t.g.matrixAutoUpdate = false; t.g.matrix.copy(v.mat); t.g.matrixWorldNeedsUpdate = true; const moto = v.esp.dos; t.volante.visible = !moto; t.volante.position.set(x, y + 0.37, z + 0.42); t.volante.rotation.set(-0.42, 0, -v.dir * 3.2, 'XYZ'); t.volante.scale.setScalar(v.esp.aro || 0.17); t.reloj.visible = primera; if (moto) { t.reloj.position.set(0, 1.12, 0.36); t.reloj.scale.setScalar(0.45); t.reloj.rotation.set(-0.7, Math.PI, 0, 'YXZ'); } else { t.reloj.position.set(x, y + 0.405, z + 0.556); t.reloj.scale.setScalar(0.84); t.reloj.rotation.set(0, Math.PI, 0); }
    if (!primera) return; const k = Math.round(v.kmh), c = Math.round((v.combustible / v.esp.tanque) * 20); if (this.leido === k * 100 + c) return; this.leido = k * 100 + c; const g = t.cv.getContext('2d'); g.fillStyle = '#0c1014'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#ffe23a'; g.font = '62px Bungee, Impact'; g.textAlign = 'right'; g.fillText(k, 158, 78); g.font = '700 26px "Barlow Condensed", Arial'; g.textAlign = 'left'; g.fillStyle = '#fff7e6'; g.fillText('km/h', 168, 76); g.fillStyle = '#3a3f46'; g.fillRect(24, 96, 208, 12); g.fillStyle = c < 4 ? '#ff4a3a' : '#35c9dc'; g.fillRect(24, 96, 10.4 * c, 12); t.reloj.material.map.needsUpdate = true;
  }
}
