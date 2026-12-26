/** Reloj del mundo y clima: despejado, nublado, lluvia y tolvanera, con transiciones suaves. */
import * as THREE from 'three';
import { amortigua, azar, suave } from '../util.js';

export const CLIMAS = { despejado: ['Despejado', 0, 0, 0], nublado: ['Nublado', 0.85, 0, 0], lluvia: ['Lluvia', 1, 1, 0], tolvanera: ['Tolvanera', 0.25, 0, 1] };
const N = 700;
export class Clima {
  constructor(escena, mundo) {
    this.m = mundo; this.c = mundo.cielo; this.actual = 'despejado'; this.falta = 260; this.r = azar(Date.now() & 0xffff); this.mojado = 0; const r = azar(91), p = new Float32Array(N * 6), k = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = r(), y = r(), z = r(); p.set([x, y, z, x, y, z], i * 6); k[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('punta', new THREE.BufferAttribute(k, 1)); this.u = { cam: { value: new THREE.Vector3() }, t: { value: 0 }, vel: { value: new THREE.Vector3(1.5, -17, 0.6) }, color: { value: new THREE.Color(0.8, 0.86, 0.95) }, op: { value: 0 }, largo: { value: 0.035 } };
    this.gotas = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute float punta; uniform vec3 cam, vel; uniform float t, largo; varying float a; void main(){ vec3 L = vec3(26., 14., 26.); vec3 p = mod(position * L + vel * t - cam, L) - L * .5; p.y += 2.; a = (1. - punta * .8) * (1. - smoothstep(9., 13., length(p.xz))); p += vel * largo * punta; gl_Position = projectionMatrix * viewMatrix * vec4(p + cam, 1.); }', fragmentShader: 'uniform vec3 color; uniform float op; varying float a; void main(){ gl_FragColor = vec4(color, op * a); }' })); this.gotas.frustumCulled = false; this.gotas.visible = false; this.gotas.renderOrder = 21; escena.add(this.gotas);
  }
  poner(k, ya = false) { this.actual = k; this.falta = this.r.entre(200, 420) * (k === 'despejado' ? 1.4 : k === 'tolvanera' ? 0.5 : 0.8); if (ya) { const [, a, b, c] = CLIMAS[k]; this.c.nub = a; this.c.lluv = b; this.c.polvo = c; this.mojado = b; this.c.aplicarHora(); } }
  get reloj() { const m = Math.floor(this.c.hora * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; }
  actualizar(dt, cam, t) {
    const c = this.c; c.hora = (c.hora + dt / 60) % 24; this.falta -= dt; if (this.falta <= 0) this.poner(this.r.de(['despejado', 'despejado', 'despejado', 'nublado', 'nublado', 'lluvia', 'lluvia', 'tolvanera'].filter((k) => k !== this.actual)));
    const [, a, b, p] = CLIMAS[this.actual]; c.nub = amortigua(c.nub, a, 0.16, dt); c.lluv = amortigua(c.lluv, b * suave(0.5, 0.85, c.nub), 0.22, dt); c.polvo = amortigua(c.polvo, p, 0.14, dt); this.mojado = amortigua(this.mojado, b ? c.lluv : 0, b ? 0.15 : 0.03, dt); this.tic = (this.tic ?? 0) - dt; if (this.tic <= 0) { this.tic = 0.1; c.aplicarHora(); this.m.aplicarLuz(this.mojado); }
    const f = Math.max(c.lluv, c.polvo); this.gotas.visible = f > 0.04; if (this.gotas.visible) { const ll = c.lluv >= c.polvo; this.u.cam.value.copy(cam.position); this.u.t.value = t % 1000; this.u.op.value = f * (ll ? 0.42 : 0.3); this.u.vel.value.set(ll ? 1.5 : 15, ll ? -17 : -0.6, ll ? 0.6 : 4); this.u.color.value.setRGB(...(ll ? [0.72, 0.8, 0.9] : [0.72, 0.5, 0.28])).multiplyScalar(1 - c.noche * 0.55); this.u.largo.value = ll ? 0.035 : 0.022; }
  }
}
