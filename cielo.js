/** Cielo con ciclo de 24 horas: sol, luna, estrellas, nubes, sierra lejana, sombras y neblina. */
import * as THREE from 'three';
import { SOMBRAS } from '../config.js';
import { azar, lim, suave, TAU } from '../util.js';

// Paleta según la altura del sol: [altura, cenit, medio, horizonte, luz, intensidad, cielo-hemisferio, suelo-hemisferio, intensidad]
const K = (a, c, m, h, l, il, hs, hg, ih) => ({ a, c: new THREE.Color(c), m: new THREE.Color(m), h: new THREE.Color(h), l: new THREE.Color(l), il, hs: new THREE.Color(hs), hg: new THREE.Color(hg), ih });
const PALETA = [
  K(-0.3, 0x070d22, 0x101c3e, 0x223258, 0xa9c0ff, 1.25, 0x7f98d8, 0x6c6688, 1.9), K(-0.1, 0x17214e, 0x4a4378, 0x9a6070, 0xa8b4ff, 0.5, 0x8a90cc, 0x80687a, 1.7), K(0.03, 0x2f4a90, 0xc47a78, 0xffa25e, 0xff9a52, 1.4, 0xb79ab4, 0xa87a5c, 1.55),
  K(0.24, 0x2f7fc4, 0x9cc6dc, 0xf6d2a0, 0xffd09a, 2.9, 0xb9d8f2, 0xc49a6c, 1.6), K(0.6, 0x2a78c8, 0x86c0e8, 0xe6e6dc, 0xfff0d8, 3.3, 0xc4e0f6, 0xc4a078, 1.75),
];
const GRIS = new THREE.Color(0x9aa0a8), LLUVIA = new THREE.Color(0x6f7a86), POLVO = new THREE.Color(0xd09a5c), _c = new THREE.Color();

export class Cielo {
  constructor(escena, tx) {
    this.escena = escena; this.dir = new THREE.Vector3(-0.62, 0.52, 0.5).normalize(); this.solReal = this.dir.clone(); this.hora = 16; this.nub = 0; this.lluv = 0; this.polvo = 0; this.noche = 0; this.distancia = 340; escena.fog = new THREE.Fog(0xdccbb6, 90, 360);
    this.u = { sol: { value: this.solReal }, luna: { value: new THREE.Vector3(0.35, 0.75, -0.5).normalize() }, h: { value: new THREE.Color() }, c: { value: new THREE.Color() }, m: { value: new THREE.Color() }, nubes: { value: tx.nubes }, t: { value: 0 }, nub: { value: 0 }, noche: { value: 0 }, luzN: { value: new THREE.Color() } };
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position.z = gl_Position.w * .99999; }',
      fragmentShader: `uniform vec3 sol,luna,h,c,m,luzN; uniform sampler2D nubes; uniform float t,nub,noche; varying vec3 d;
        float az(vec3 p){ return fract(sin(dot(p, vec3(12.98,78.23,37.7))) * 43758.54); }
        void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
          vec3 k = mix(h, m, smoothstep(0., .22, y)); k = mix(k, c, smoothstep(.12, .75, y));
          float s = max(dot(v, sol), 0.), dia = 1. - noche; k += vec3(1.,.72,.4) * (pow(s, 6.) * .22 + pow(s, 60.) * .35) * dia * (1. - nub * .8); k += vec3(1.,.9,.7) * smoothstep(.9992, .9997, s) * 6. * (1. - nub);
          if (noche > .02) { vec3 q = floor(v * 190.); float e = az(q); vec3 f = fract(v * 190.) - .5; k += vec3(.9,.95,1.) * step(.9965, e) * smoothstep(.34, .0, length(f)) * (.5 + .5 * sin(t * 2. + e * 90.)) * noche * smoothstep(.02,.25,y) * (1. - nub); float l = dot(v, luna); k += vec3(.95,.93,.82) * (smoothstep(.99935, .9995, l) * 1.3 + pow(max(l, 0.), 90.) * .16) * noche * (1. - nub * .9); }
          vec2 p = v.xz / (y + .18); float a = texture2D(nubes, p * .11 + vec2(t * .0012, 0.)).r, b = texture2D(nubes, p * .31 + vec2(t * .002, .3)).r, um = mix(.52, .26, nub);
          float n = smoothstep(um, um + .26, a * .72 + b * .3) * smoothstep(.02, .2, y); vec3 luz = mix(luzN * vec3(.64,.56,.56), luzN * 1.25, clamp(1.15 - (a - .5) * 1.5, .0, 1.));
          k = mix(k, luz, n * mix(.86, .96, nub)); gl_FragColor = vec4(k, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.boveda = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), this.mat); this.boveda.frustumCulled = false; this.boveda.renderOrder = 10; escena.add(this.boveda); this.sierra = this._sierra(); escena.add(this.sierra);
    this.sol = new THREE.DirectionalLight(0xffdca6, 3.1); this.sol.castShadow = true; escena.add(this.sol, this.sol.target); this.hemi = new THREE.HemisphereLight(0xb9d8f2, 0xc49a6c, 1.65); escena.add(this.hemi); this.aplicarHora();
  }
  /** Tres cordones de sierra con volumen real, siempre detrás de la ciudad. */
  _sierra() {
    const g = new THREE.Group(), r = azar(61); this.matSierra = [];
    [[390, 62, 0xb79a86], [450, 96, 0xaea1a2], [520, 140, 0xa9adbd]].forEach(([R, alto, col], c) => {
      const n = 150, p = [], idx = [], f = [r() * 9, r() * 9, r() * 9];
      for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, h = alto * (0.42 + 0.26 * Math.sin(a * 5 + f[0]) + 0.17 * Math.sin(a * 11 + f[1]) + 0.13 * Math.sin(a * 27 + f[2]) + r() * 0.07), x = Math.cos(a), z = Math.sin(a), q = Math.max(6, h); p.push(x * (R - 70), -14, z * (R - 70), x * (R - 26 + r() * 12), q * 0.52, z * (R - 26 + r() * 12), x * R, q, z * R); if (i < n) { const b = i * 3; for (const k of [0, 1]) idx.push(b + k, b + k + 1, b + k + 4, b + k, b + k + 4, b + k + 3); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(idx); const mat = new THREE.MeshLambertMaterial({ color: col, fog: false, side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.32 }); mat.userData.base = new THREE.Color(col);
      mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n gl_Position.z = gl_Position.w * ${(0.9999 + c * 0.00002).toFixed(6)};`); }; mat.customProgramCacheKey = () => 'sierra' + c; const m = new THREE.Mesh(geo.toNonIndexed(), mat); m.geometry.computeVertexNormals(); m.frustumCulled = false; g.add(m); this.matSierra.push(mat);
    }); return g;
  }
  configurar(renderer, config) {
    const s = SOMBRAS[config.sombras]; this.sol.castShadow = s.mapa > 0; renderer.shadowMap.enabled = s.mapa > 0;
    if (s.mapa) { const c = this.sol.shadow.camera, R = s.radio; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 190; c.updateProjectionMatrix(); if (this.sol.shadow.mapSize.x !== s.mapa) { this.sol.shadow.mapSize.set(s.mapa, s.mapa); this.sol.shadow.map?.dispose(); this.sol.shadow.map = null; } this.sol.shadow.bias = -0.0006; this.sol.shadow.normalBias = 0.035; this.radio = R; } this.distancia = config.distancia; this.aplicarHora();
  }
  /** Calcula colores y luces para this.hora (0-24) y el clima. */
  aplicarHora() {
    const th = ((this.hora - 6) / 12) * Math.PI; this.solReal.set(Math.cos(th), Math.sin(th) * 0.92, 0.5).normalize(); const a = this.solReal.y; let i = 0; while (i < PALETA.length - 2 && a > PALETA[i + 1].a) i++; const A = PALETA[i], B = PALETA[i + 1], t = lim((a - A.a) / (B.a - A.a), 0, 1), mix = (k, d) => d.copy(A[k]).lerp(B[k], t), num = (k) => A[k] + (B[k] - A[k]) * t;
    const N = this.nub, R = this.lluv, P = this.polvo, brillo = lim(0.16 + suave(-0.15, 0.25, a) * 0.84, 0, 1); this.noche = 1 - suave(-0.12, 0.08, a); const luna = a < -0.06;
    mix('c', this.u.c.value).lerp(_c.copy(GRIS).lerp(LLUVIA, R).multiplyScalar(brillo * 0.85), N * 0.88).lerp(_c.copy(POLVO).multiplyScalar(brillo * 0.8), P * 0.85); mix('m', this.u.m.value).lerp(_c.copy(GRIS).lerp(LLUVIA, R).multiplyScalar(brillo), N * 0.85).lerp(_c.copy(POLVO).multiplyScalar(brillo), P * 0.92); mix('h', this.u.h.value).lerp(_c.copy(GRIS).lerp(LLUVIA, R * 0.7).multiplyScalar(brillo * 1.1), N * 0.8).lerp(_c.copy(POLVO).multiplyScalar(brillo * 1.05), P * 0.95);
    this.u.luzN.value.set(1.02, 0.94, 0.86).lerp(_c.set(0.95, 0.55, 0.45), suave(0.2, 0.02, a) * (1 - this.noche)).multiplyScalar(brillo * (1 - R * 0.35)); this.u.nub.value = Math.max(N, P * 0.6); this.u.noche.value = this.noche;
    mix('l', this.sol.color); const paso = suave(0, 0.05, Math.abs(a + 0.06)); this.sol.intensity = num('il') * (1 - N * 0.78) * (1 - P * 0.55) * paso; mix('hs', this.hemi.color).lerp(_c.copy(GRIS).multiplyScalar(Math.max(0.5, brillo)), N * 0.7).lerp(_c.copy(POLVO).multiplyScalar(brillo), P * 0.6); mix('hg', this.hemi.groundColor); this.hemi.intensity = num('ih') * (1 + N * 0.12);
    if (luna) this.dir.copy(this.u.luna.value); else this.dir.set(this.solReal.x, Math.max(0.2, this.solReal.y), this.solReal.z).normalize();
    const f = this.escena.fog, D = this.distancia; f.color.copy(this.u.h.value).lerp(this.u.m.value, 0.25).multiplyScalar(0.94); f.near = D * 0.45 * (1 - R * 0.6) * (1 - P * 0.93); f.far = D * 1.75 * (1 - R * 0.42) * (1 - P * 0.72); for (const m of this.matSierra) { m.color.copy(m.userData.base).lerp(f.color, 0.25 + P * 0.7 + R * 0.4 + this.noche * 0.2); m.emissive.copy(m.color); m.emissiveIntensity = 0.32 * brillo + P * 0.4; }
  }
  actualizar(foco, camara, t) {
    this.boveda.position.copy(camara.position); this.sierra.position.set(camara.position.x * 0.9, 0, camara.position.z * 0.95); this.u.t.value = t;
    // La sombra sigue al jugador a saltos de un texel para que las orillas no tiemblen.
    if (this.sol.castShadow) { const paso = (this.radio * 2) / this.sol.shadow.mapSize.x, L = this.dir, u = _u.set(0, 1, 0).cross(L).normalize(), v = _v.copy(L).cross(u), a = Math.round(foco.dot(u) / paso) * paso, b = Math.round(foco.dot(v) / paso) * paso, c = foco.dot(L); this.sol.target.position.copy(u).multiplyScalar(a).addScaledVector(v, b).addScaledVector(L, c); this.sol.position.copy(this.sol.target.position).addScaledVector(L, 95); }
  }
}
const _u = new THREE.Vector3(), _v = new THREE.Vector3();
