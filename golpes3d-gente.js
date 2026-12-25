// TRES GOLPES 3D - personas: esqueleto, captura de movimiento, cinemática inversa y caídas físicas
import * as T from './three.module.min.js';
const N = 27, MAXG = 48, sq = Math.sqrt, abs = Math.abs, sin = Math.sin, cos = Math.cos;
export const B = {}; ['hips', 'spine', 'chest', 'neck', 'head', 'claL', 'claR', 'armL', 'armR', 'foreL', 'foreR', 'hanL', 'hanR', 'finL', 'finR', 'tipL', 'tipR', 'thuL', 'thuR', 'thiL', 'thiR', 'shiL', 'shiR', 'fooL', 'fooR', 'toeL', 'toeR'].forEach((n, i) => { B[n] = i; });
const PA = [-1, 0, 1, 2, 3, 2, 2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 11, 12, 0, 0, 19, 20, 21, 22, 23, 24];
// ---- cuaterniones en arreglos planos ----
const qm = (o, i, a, j, b, k) => { const x = a[j], y = a[j + 1], z = a[j + 2], w = a[j + 3], X = b[k], Y = b[k + 1], Z = b[k + 2], W = b[k + 3]; o[i] = w * X + x * W + y * Z - z * Y; o[i + 1] = w * Y - x * Z + y * W + z * X; o[i + 2] = w * Z + x * Y - y * X + z * W; o[i + 3] = w * W - x * X - y * Y - z * Z; };
const qv = (q, j, x, y, z, o) => { const a = q[j], b = q[j + 1], c = q[j + 2], w = q[j + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o; };
const qEntre = (a, b, o) => { const la = sq(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1, lb = sq(b[0] * b[0] + b[1] * b[1] + b[2] * b[2]) || 1; let x = (a[1] * b[2] - a[2] * b[1]) / (la * lb), y = (a[2] * b[0] - a[0] * b[2]) / (la * lb), z = (a[0] * b[1] - a[1] * b[0]) / (la * lb), w = 1 + (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb); if (w < 1e-4) { x = 0; y = 1; z = 0; w = 0; } const l = sq(x * x + y * y + z * z + w * w); o[0] = x / l; o[1] = y / l; o[2] = z / l; o[3] = w / l; return o; };
const qEje = (x, y, z, a, o = [0, 0, 0, 1]) => { const s = sin(a / 2), l = sq(x * x + y * y + z * z) || 1; o[0] = x / l * s; o[1] = y / l * s; o[2] = z / l * s; o[3] = cos(a / 2); return o; };
const qInv = q => [-q[0], -q[1], -q[2], q[3]], mul = (a, b) => { const o = [0, 0, 0, 1]; qm(o, 0, a, 0, b, 0); return o; };
const res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sum = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k], cru = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], lar = a => sq(pun(a, a)), uni = a => esc(a, 1 / (lar(a) || 1));
const qMarco = (x, y, z) => { // ejes columna -> cuaternión
  const m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], t = m00 + m11 + m22; let s;
  if (t > 0) { s = .5 / sq(t + 1); return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, .25 / s]; } if (m00 > m11 && m00 > m22) { s = 2 * sq(1 + m00 - m11 - m22); return [.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; } if (m11 > m22) { s = 2 * sq(1 + m11 - m00 - m22); return [(m01 + m10) / s, .25 * s, (m12 + m21) / s, (m02 - m20) / s]; } s = 2 * sq(1 + m22 - m00 - m11); return [(m02 + m20) / s, (m12 + m21) / s, .25 * s, (m10 - m01) / s]; };
const marco = (d, up) => { const z = uni(d), x = uni(cru(up, z)); return qMarco(x, cru(z, x), z); }; // z = dirección
const sua = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, mez = (a, b, k) => a + (b - a) * k; export { sua };

export function creaGente(json, bin, clips, abin, atlas, normales, { S, luz, soloProf }) {
  // ---------- mallas ----------
  const FILAS = 64, tHu = new T.DataTexture(new Float32Array(N * 3 * FILAS * 4), N * 3, FILAS, T.RGBAFormat, T.FloatType), HD = tHu.image.data; tHu.needsUpdate = true;
  const uni0 = { ...S, tHu: { value: tHu }, tPer: { value: atlas }, tNor: { value: normales } };
  const VC = `precision highp float;precision highp sampler2DArray;uniform highp sampler2D tHu;in vec4 hue,pes;in vec4 ins;`, VM = `int f=int(ins.x+.5);mat4x3 m=mat4x3(0.);vec4 a0=vec4(0),a1=vec4(0),a2=vec4(0);float sw=1./max(pes.x+pes.y+pes.z+pes.w,.001);for(int i=0;i<4;i++){float w=pes[i]*sw;if(w<=0.)continue;int c=int(hue[i]+.5)*3;a0+=texelFetch(tHu,ivec2(c,f),0)*w;a1+=texelFetch(tHu,ivec2(c+1,f),0)*w;a2+=texelFetch(tHu,ivec2(c+2,f),0)*w;}vec4 q=vec4(position*esc+mn,1.);vec3 wp=vec3(dot(a0,q),dot(a1,q),dot(a2,q));`;
  const mats = [], mat = d => new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...uni0, mn: { value: new T.Vector3() }, esc: { value: new T.Vector3() }, ...d } });
  const VS = `${VC}uniform vec3 mn,esc;in vec4 col,her;out vec3 vW,vN,vR;out vec2 vU;flat out vec4 vI;flat out vec4 vC;flat out vec4 vH;void main(){${VM}vW=wp;vec3 n=normal;vN=normalize(vec3(dot(a0.xyz,n),dot(a1.xyz,n),dot(a2.xyz,n)));vR=q.xyz;vU=uv;vI=ins;vC=col;vH=her;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
  const FS = () => `${luz()}
precision highp sampler2DArray;uniform sampler2DArray tPer,tNor;in vec3 vR;in vec2 vU;flat in vec4 vI,vC,vH;
void main(){if(vW.y<uCorte)discard;vec4 t=texture(tPer,vec3(vU,vI.y));if(t.a<.45)discard;vec3 q=texture(tNor,vec3(vU,vI.y)).rgb;bool piel=q.b>.72&&q.b<.86,pelo=q.b>.3&&q.b<.5,vid=q.b>.92;bool ropa=vU.x>.5&&vU.y<.5;
vec3 V3=uCam-vW;float dist=length(V3);V3/=dist;vec3 ng=normalize(vN);if(!gl_FrontFacing)ng=-ng;vec3 n=ng;
vec3 px=dFdx(vW),py=dFdy(vW);vec2 ux=dFdx(vU),uy=dFdy(vU);float de=ux.x*uy.y-ux.y*uy.x;if(abs(de)>1e-14&&dist<90.){vec3 Tn=normalize((px*uy.y-py*ux.y)/de),Bn=normalize((py*ux.x-px*uy.x)/de);vec2 h=(q.rg-.5)*2.;n=normalize(ng+(Tn*h.x-Bn*h.y)*(piel?.55:1.)*smoothstep(90.,30.,dist));}
vec3 alb=lin(t.rgb);if(ropa&&vC.a>.5)alb*=vR.y>6.3?vC.rgb:mix(vec3(1),vec3(.62,.62,.68),vC.a-.5);float rug=piel?.50:vid?.08:pelo?.42:.86;
#if CAL>0
if(ropa&&dist<40.)alb*=.90+.2*h2(floor(vU*1400.));
#endif
if(vH.w>0.){float d=length((vR-vH.xyz)*vec3(1,.8,1.)),b=smoothstep(vH.w,vH.w*.35,d+(vn(vR.xy*2.6)+vn(vR.zy*2.6)-1.)*vH.w*.55);alb=mix(alb,vec3(.10,.004,.004),b*.93);rug=mix(rug,.22,b);}
float ao=mix(.6,1.,smoothstep(0.,4.,vR.y));vec3 c=ilumina(alb,n,ng,V3,rug,0.,ao,piel?1.:0.);
if(pelo){float k=pow(max(0.,1.-abs(dot(normalize(cross(n,vec3(1,0,.2))),normalize(V3+dSol)))),6.);c+=alb*cSol*k*.12;}
sale=vec4(cierra(c),1.);}`;
  const VP = `${VC}uniform vec3 mn,esc;out vec2 vU;flat out float vL;void main(){${VM}vU=uv;vL=ins.y;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`, FP = `precision highp float;precision highp sampler2DArray;uniform sampler2DArray tPer;in vec2 vU;flat in float vL;out vec4 o;void main(){o=vec4(1.);if(vU.x>.24&&vU.y>.5&&texture(tPer,vec3(vU,vL)).a<.45)discard;}`;
  const at = (A, o, n, k, norm) => new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new A(bin, o, n * k), k), k, 0, norm), grupo = new T.Group();
  const mallas = json.pers.map((p, t) => p.lod.map((l, lod) => {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', at(Uint16Array, l.p, l.nv, 3, true)); g.setAttribute('normal', at(Int8Array, l.n, l.nv, 3, true)); g.setAttribute('uv', at(Uint16Array, l.u, l.nv, 2, true)); g.setAttribute('hue', at(Uint8Array, l.j, l.nv, 4, false)); g.setAttribute('pes', at(Uint8Array, l.w, l.nv, 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, l.i, l.nt * 3), 1));
    for (const [n, k] of [['ins', 4], ['col', 4], ['her', 4]]) { const a = new T.InstancedBufferAttribute(new Float32Array(16 * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0;
    const m = mat({ mn: { value: new T.Vector3(...l.min) }, esc: { value: new T.Vector3(...l.esc) } }), z = mat({ mn: m.uniforms.mn, esc: m.uniforms.esc }); m.vertexShader = VS; m.fragmentShader = FS(); z.vertexShader = VP; z.fragmentShader = FP; mats.push(m); const o = new T.Mesh(g, m); o.frustumCulled = false; o.userData.prof = z; o.userData.gente = 1; grupo.add(o); return o;
  }));
  const rehaz = () => { for (const m of mats) { m.fragmentShader = FS(); m.needsUpdate = true; } };
  // ---------- clips ----------
  const CL = {}; for (const c of clips) CL[c.n] = { ...c, P: new Int16Array(abin, c.p, c.f * 3), Q: new Int16Array(abin, c.q, c.f * N * 4) };
  const Jp = json.pers.map(p => new Float32Array(p.J.flat())), alt0 = json.pers[3].J[0][1];
  function muestra(c, t, o) { // t en cuadros
    const f = c.f, a = c.cic ? ((Math.floor(t) % f) + f) % f : Math.max(0, Math.min(f - 1, Math.floor(t))), b = c.cic ? (a + 1) % f : Math.min(f - 1, a + 1), k = t - Math.floor(t), Q = c.Q, P = c.P; for (let i = 0; i < 3; i++) o.p[i] = mez(P[a * 3 + i], P[b * 3 + i], k) / 200;
    for (let i = 0, A = a * N * 4, D = b * N * 4; i < N * 4; i += 4, A += 4, D += 4) { let x = Q[A], y = Q[A + 1], z = Q[A + 2], w = Q[A + 3], X = Q[D], Y = Q[D + 1], Z = Q[D + 2], W = Q[D + 3], s = x * X + y * Y + z * Z + w * W < 0 ? -k : k; const r = 1 - k; x = x * r + X * s; y = y * r + Y * s; z = z * r + Z * s; w = w * r + W * s; const l = 1 / sq(x * x + y * y + z * z + w * w); o.q[i] = x * l; o.q[i + 1] = y * l; o.q[i + 2] = z * l; o.q[i + 3] = w * l; } return o; }
  const pose = () => ({ p: new Float32Array(3), q: new Float32Array(N * 4) }), copia = (o, a) => { o.p.set(a.p); o.q.set(a.q); };
  function funde(o, b, k, sel) { if (k <= 0) return; for (let i = 0; i < 3; i++) if (!sel) o.p[i] += (b.p[i] - o.p[i]) * k; for (let i = 0; i < N; i++) { const w = sel ? k * sel[i] : k; if (!w) continue; const j = i * 4, A = o.q, D = b.q, s = A[j] * D[j] + A[j + 1] * D[j + 1] + A[j + 2] * D[j + 2] + A[j + 3] * D[j + 3] < 0 ? -w : w, r = 1 - w, x = A[j] * r + D[j] * s, y = A[j + 1] * r + D[j + 1] * s, z = A[j + 2] * r + D[j + 2] * s, u = A[j + 3] * r + D[j + 3] * s, l = 1 / sq(x * x + y * y + z * z + u * u); A[j] = x * l; A[j + 1] = y * l; A[j + 2] = z * l; A[j + 3] = u * l; } }
  const ARRIBA = new Float32Array(N); for (const n in B) if (!/thi|shi|foo|toe|hips/.test(n)) ARRIBA[B[n]] = 1; ARRIBA[1] = .5;
  const t1 = pose(), t2 = pose(), Gq = new Float32Array(N * 4), Gp = new Float32Array(N * 3), v = [0, 0, 0], libres = []; for (let i = FILAS - 1; i >= 0; i--) libres.push(i);
  // ---------- actores ----------
  function nuevo(tipo) { return { tipo, fila: libres.pop() ?? 0, po: pose(), fase: Math.random() * 30, tq: Math.random() * 100, w: 0, wr: 0, aim: 0, her: [0, 0, 0, 0], col: [1, 1, 1, 0], rag: null, sen: 0, ley: 0, y: 0, M: null, vis: true, puno: .35, guar: 0, trans: 0, prev: null, mira: 0, G: { p: new Float32Array(N * 3), q: new Float32Array(N * 4) } }; }
  function quita(o) { if (o && !o.muerto) { o.muerto = true; libres.push(o.fila); } }
  function cinem(o) { const J = Jp[o.tipo], q = o.po.q; for (let i = 0; i < N; i++) { const p = PA[i], j = i * 4, k = i * 3; if (p < 0) { Gq[0] = q[0]; Gq[1] = q[1]; Gq[2] = q[2]; Gq[3] = q[3]; const e = J[1] / alt0; Gp[0] = o.po.p[0]; Gp[1] = o.po.p[1] * e; Gp[2] = o.po.p[2]; continue; } qm(Gq, j, Gq, p * 4, q, j); qv(Gq, p * 4, J[k] - J[p * 3], J[k + 1] - J[p * 3 + 1], J[k + 2] - J[p * 3 + 2], v); Gp[k] = Gp[p * 3] + v[0]; Gp[k + 1] = Gp[p * 3 + 1] + v[1]; Gp[k + 2] = Gp[p * 3 + 2] + v[2]; } }
  const pos = i => [Gp[i * 3], Gp[i * 3 + 1], Gp[i * 3 + 2]], gq = i => [Gq[i * 4], Gq[i * 4 + 1], Gq[i * 4 + 2], Gq[i * 4 + 3]], ponQ = (i, q) => { Gq[i * 4] = q[0]; Gq[i * 4 + 1] = q[1]; Gq[i * 4 + 2] = q[2]; Gq[i * 4 + 3] = q[3]; };
  const HJ = Array.from({ length: N }, (_, i) => { const r = []; for (let k = i + 1; k < N; k++) { let a = PA[k]; while (a >= i) { if (a === i) { r.push(k); break; } a = PA[a]; } } return r; });
  const gira = (o, i, q) => { qm(Gq, i * 4, q, 0, Gq, i * 4); const x = Gp[i * 3], y = Gp[i * 3 + 1], z = Gp[i * 3 + 2]; for (const k of HJ[i]) { qm(Gq, k * 4, q, 0, Gq, k * 4); qv(q, 0, Gp[k * 3] - x, Gp[k * 3 + 1] - y, Gp[k * 3 + 2] - z, v); Gp[k * 3] = x + v[0]; Gp[k * 3 + 1] = y + v[1]; Gp[k * 3 + 2] = z + v[2]; } };
  function ik(o, a, b, c, meta, polo, w = 1) { // dos huesos
    if (w <= 0) return; const A = pos(a), P = pos(b), D = pos(c), l1 = lar(res(P, A)), l2 = lar(res(D, P)); let m = w < 1 ? [mez(D[0], meta[0], w), mez(D[1], meta[1], w), mez(D[2], meta[2], w)] : meta, d = res(m, A), L = lar(d); const mx = (l1 + l2) * .998; if (L > mx) { d = esc(d, mx / L); L = mx; } if (L < abs(l1 - l2) + .05) L = abs(l1 - l2) + .05; const u = uni(d); let pl = res(polo, A); if (w < 1) pl = [mez(P[0] - A[0], pl[0], w), mez(P[1] - A[1], pl[1], w), mez(P[2] - A[2], pl[2], w)]; pl = uni(sum(pl, u, -pun(pl, u))); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = sq(Math.max(0, l1 * l1 - x * x)), E = sum(sum(A, u, x), pl, h), q = [0, 0, 0, 1];
    qEntre(res(P, A), res(E, A), q); gira(o, a, q); qEntre(res(pos(c), pos(b)), res(sum(A, u, L), pos(b)), q); gira(o, b, q); }
  // marcos de la mano en reposo
  const MANO = json.pers.map((p, t) => [0, 1].map(s => { const J = p.J, d = uni(res(J[13 + s], J[11 + s])), th = res(J[17 + s], J[11 + s]), pal = uni(esc(cru(d, th), s ? -1 : 1)); return { d, pal, q: qMarco(uni(cru(pal, d)), pal, d) }; }));
  function mano(o, s, dir, palma, w = 1) { if (w <= 0) return; const m = MANO[o.tipo][s], d = uni(dir), pa = uni(sum(palma, d, -pun(palma, d))), Q = qMarco(uni(cru(pa, d)), pa, d); let q = mul(Q, qInv(m.q)); if (w < 1) { const a = gq(11 + s), k = a[0] * q[0] + a[1] * q[1] + a[2] * q[2] + a[3] * q[3] < 0 ? -w : w; q = [0, 1, 2, 3].map(i => a[i] * (1 - w) + q[i] * k); const l = Math.hypot(...q); q = q.map(x => x / l); } gira(o, 11 + s, mul(q, qInv(gq(11 + s)))); }
  function puno(o, s, k, t = k) { const m = MANO[o.tipo][s], e = cru(m.d, m.pal), g = qEje(e[0], e[1], e[2], k * 1.45), h = qEje(e[0], e[1], e[2], k * 1.7), j = o.po.q; j.set(g, (13 + s) * 4); j.set(h, (15 + s) * 4); j.set(qEje(e[0], e[1], e[2], t * .5), (17 + s) * 4); }
  // ---------- muñeco físico ----------
  const RB = [0, 2, 4, 7, 8, 9, 10, 11, 12, 19, 20, 21, 22, 23, 24], RI = {}; RB.forEach((b, i) => { RI[b] = i; }); // 15 puntos + tope de la cabeza (15)
  const RP = [[7, 9], [9, 11], [8, 10], [10, 12], [19, 21], [21, 23], [20, 22], [22, 24], [0, 19], [0, 20], [19, 20], [2, 7], [2, 8], [7, 8], [0, 2], [2, 4], [7, 19], [8, 20], [7, 20], [8, 19], [0, 7], [0, 8], [2, 19], [2, 20]].map(([a, b]) => [RI[a], RI[b]]), RAD = [.95, 1.0, .75, .7, .7, .35, .35, .3, .3, .75, .75, .5, .5, .45, .45, .62];
  function suelta(o, vx, vy, vz, giro = 0) { // convierte la pose actual (mundo) en puntos con velocidad
    const r = { p: [], a: [], L: [], t: 0, quieto: 0 }, g = o.G; for (const b of RB) { r.p.push([g.p[b * 3], g.p[b * 3 + 1], g.p[b * 3 + 2]]); } const hq = [0, 1, 2, 3].map(i => g.q[16 + i]), T0 = qv(hq, 0, 0, 1.35, .25, [0, 0, 0]); r.p.push(sum(r.p[2], T0)); const c = r.p[0], ran = () => (Math.random() - .5) * .05;
    r.p.forEach((q, i) => { const h = (q[1] - c[1]) / 5, k = 1 + h * giro; r.a.push([q[0] - (vx * k + ran()), q[1] - (vy + ran()), q[2] - (vz * k + ran())]); }); r.R = [...RP, [2, 15], [15, RI[7]], [15, RI[8]], [2, RI[7]], [2, RI[8]], [15, 1]]; r.L = r.R.map(([a, b]) => lar(res(r.p[a], r.p[b])));
    const Jt = Jp[o.tipo], lj = (a, b) => Math.hypot(Jt[a * 3] - Jt[b * 3], Jt[a * 3 + 1] - Jt[b * 3 + 1], Jt[a * 3 + 2] - Jt[b * 3 + 2]); r.mn = [[RI[7], RI[11], lj(7, 9) * .75], [RI[8], RI[12], lj(8, 10) * .75], [RI[19], RI[23], lj(19, 21) * .9], [RI[20], RI[24], lj(20, 22) * .9], [RI[21], RI[22], 1.1], [RI[23], RI[24], 1.0], [2, RI[21], 5], [2, RI[22], 5], [RI[11], 0, 1.5], [RI[12], 0, 1.5]]; r.ref = { q: Float32Array.from(g.q), p: Float32Array.from(g.p) }; o.rag = r; }
  function pasoRag(o, suelo, pared) { const r = o.rag; r.t++; if (r.quieto > 40) return; let mv = 0; const n = r.p.length;
    for (let i = 0; i < n; i++) { const p = r.p[i], a = r.a[i]; let x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2]; mv += abs(x) + abs(y) + abs(z); const s = suelo(p[0], p[2]) + RAD[i], toca = p[1] <= s + .05, f = toca ? .62 : .992; a[0] = p[0]; a[1] = p[1]; a[2] = p[2]; p[0] += x * f; p[1] += y * (toca ? .5 : .995) - .0182; p[2] += z * f; }
    for (let k = 0; k < 7; k++) { r.R.forEach(([a, b], i) => { const p = r.p[a], q = r.p[b], d = res(q, p), l = lar(d) || .001, e = (l - r.L[i]) / l * .5; for (let j = 0; j < 3; j++) { p[j] += d[j] * e; q[j] -= d[j] * e; } }); for (const [a, b, m] of r.mn) { const p = r.p[a], q = r.p[b], d = res(q, p), l = lar(d) || .001; if (l < m) { const e = (l - m) / l * .5; for (let j = 0; j < 3; j++) { p[j] += d[j] * e; q[j] -= d[j] * e; } } }
      for (let i = 0; i < n; i++) { const p = r.p[i], s = suelo(p[0], p[2]) + RAD[i]; if (p[1] < s) p[1] = s; if (pared && pared(p[0], p[2])) { const a = r.a[i]; if (!pared(a[0], p[2])) p[0] = a[0]; else if (!pared(p[0], a[2])) p[2] = a[2]; else { p[0] = a[0]; p[2] = a[2]; } } } }
    r.quieto = mv < n * .035 && r.t > 30 ? r.quieto + 1 : 0; }
  function huesosRag(o) { // puntos -> rotaciones globales
    const r = o.rag, J = Jp[o.tipo], P = b => r.p[RI[b]], j = b => [J[b * 3], J[b * 3 + 1], J[b * 3 + 2]], base = (dx, up) => { const y = uni(up), x = uni(sum(dx, y, -pun(dx, y))); return qMarco(x, y, cru(x, y)); };
    const medT = esc(sum(P(7), P(8)), .5), medR = esc(sum(j(7), j(8)), .5), qh = mul(base(res(P(19), P(20)), res(medT, P(0))), qInv(base(res(j(19), j(20)), res(medR, j(0))))), qc = mul(base(res(P(7), P(8)), res(medT, P(0))), qInv(base(res(j(7), j(8)), res(medR, j(0)))));
    const pon = (b, q, p) => { ponQ(b, q); if (p) { Gp[b * 3] = p[0]; Gp[b * 3 + 1] = p[1]; Gp[b * 3 + 2] = p[2]; } else { const a = PA[b]; qv(Gq, a * 4, J[b * 3] - J[a * 3], J[b * 3 + 1] - J[a * 3 + 1], J[b * 3 + 2] - J[a * 3 + 2], v); Gp[b * 3] = Gp[a * 3] + v[0]; Gp[b * 3 + 1] = Gp[a * 3 + 1] + v[1]; Gp[b * 3 + 2] = Gp[a * 3 + 2] + v[2]; } };
    pon(0, qh, P(0)); const qs = [0, 1, 2, 3].map(i => qh[i] + (pun(qh, qc) + qh[3] * qc[3] < 0 ? -qc[i] : qc[i])), l = Math.hypot(...qs); pon(1, qs.map(x => x / l)); pon(2, qc); const hd = mul(qEntre(qv(qc, 0, 0, 1.35, .25, [0, 0, 0]), res(r.p[15], P(4)), [0, 0, 0, 1]), qc); pon(3, qc); pon(4, hd);
    for (const s of [0, 1]) { pon(5 + s, qc); const h = (b, h, p) => { const d0 = qv(p, 0, ...res(j(h), j(b)), [0, 0, 0]); return mul(qEntre(d0, res(P(h), P(b)), [0, 0, 0, 1]), p); }; const qa = h(7 + s, 9 + s, qc); pon(7 + s, qa); const qf = h(9 + s, 11 + s, qa); pon(9 + s, qf); for (const b of [11, 13, 15, 17]) pon(b + s, qf); const qt = h(19 + s, 21 + s, qh); pon(19 + s, qt); const qk = h(21 + s, 23 + s, qt); pon(21 + s, qk); pon(23 + s, qk); pon(25 + s, qk); } }
  // ---------- pose de cada cuadro ----------
  function anima(o, e, dt) {
    const po = o.po, sp = e.vel || 0; o.y = e.y;
    if (e.rag) { if (!o.rag) { suelta(o, e.rx || 0, e.ry ?? .05, e.rz || 0, e.rg ?? .6); } o.rac = (o.rac || 0) + dt * 60; let k = 0; while (o.rac >= 1 && k++ < 4) { o.rac--; pasoRag(o, e.suelo, e.pared); } huesosRag(o); guarda(o); escribe(o, null); return; }
    if (o.rag) { const h = o.rag.p[0]; o.rag = null; o.trans = 0; }
    // marcha
    const obj = sp > 1.2 ? 1 : 0; o.w += (obj - o.w) * Math.min(1, dt * 9); const run = Math.max(0, Math.min(1, (sp - 12) / 9)); o.wr += (run - o.wr) * Math.min(1, dt * 7);
    const cw = [1, 4, 10, 12, 13].includes(o.tipo) ? CL.camina2 : CL.camina, cr = CL.corre; o.fase += dt * (sp > 1.2 ? mez(sp / cw.vel * 30 / cw.f, sp / cr.vel * 30 / cr.f, o.wr) : 0) * (e.atras ? -1 : 1); o.tq += dt * 30;
    muestra(e.platica ? CL.platica : e.guardia ? CL.guardia : CL.quieto, o.tq, po); if (o.w > .01) { muestra(cw, o.fase * cw.f, t1); if (o.wr > .01) { muestra(cr, (o.fase + .06) * cr.f, t2); funde(t1, t2, o.wr); } funde(po, t1, sua(o.w)); }
    if (e.levanta == null) { const q = po.q, k = e.golpe != null || e.guardia ? .35 : .62; for (const b of [3, 4]) { const j = b * 4, s = q[j + 3] < 0 ? -1 : 1; q[j] *= 1 - k; q[j + 1] *= 1 - k * .5; q[j + 2] *= 1 - k; q[j + 3] = q[j + 3] * (1 - k) + s * k; const l = Math.hypot(q[j], q[j + 1], q[j + 2], q[j + 3]); q[j] /= l; q[j + 1] /= l; q[j + 2] /= l; q[j + 3] /= l; } }
    if (e.golpe != null) { const c = e.manoI ? CL.golpeI : CL.golpeD, k = e.golpe; muestra(c, k * (c.f - 1), t1); funde(po, t1, Math.min(1, k * 7, (1 - k) * 4) * (o.w > .4 ? .9 : 1), o.w > .4 ? ARRIBA : null); }
    if (e.salto != null) { muestra(CL.salta, 6 + e.salto * 12, t1); t1.p[1] = po.p[1] - .5; funde(po, t1, .85); }
    if (e.levanta != null) { muestra(CL.levanta, e.levanta * (CL.levanta.f - 1), t1); funde(po, t1, sua(Math.min(1, (1 - e.levanta) * 8))); }
    if (e.sienta > 0) { muestra(CL.sentado, 0, t1); t1.p[0] = 0; t1.p[2] = 0; t1.p[1] = 3.3; funde(po, t1, e.sienta); }
    const pu = e.arma ? .82 : e.puno ?? (e.golpe != null || e.guardia ? 1 : .32); o.puno += (pu - o.puno) * Math.min(1, dt * 14); puno(o, 0, o.puno); puno(o, 1, o.puno);
    if (e.tra > 0 && o.prev) funde(po, o.prev, sua(e.tra));
    cinem(o); if (e.inclina) { const q = qEje(e.inclina[0], 0, e.inclina[1], e.inclina[2]); gira(o, 1, q); }
    o.aim += ((e.apunta ? 1 : 0) - o.aim) * Math.min(1, dt * (e.apunta ? 16 : 6)); const ld = v3 => v3;
    if (e.arma && o.aim > .01) { // dos manos en el arma, al frente
      const k = o.aim, ret = e.retro || 0, pi = e.pitch || 0; gira(o, 1, qEje(0, 1, 0, -.18 * k)); gira(o, 4, qEje(0, 1, 0, .12 * k)); const c = pos(2), h = [c[0] * .3 - .15, c[1] + 1.35 + pi * 3.6 + ret * .5, c[2] + (e.arma > 1 ? 2.75 : 3.15) - ret * .9]; ik(o, 8, 10, 12, sum(h, [-.12, 0, -.55]), [-3.4, c[1] - 2.4, c[2] + .6], k); mano(o, 1, [.10, pi - .05 + ret * .5, 1], [1, 0, -.1], k); const g = e.arma > 1 ? sum(h, [.35, -.25, 1.35]) : sum(h, [.42, -.22, -.45]); ik(o, 7, 9, 11, g, [3.4, c[1] - 2.4, c[2] + .6], k); mano(o, 0, e.arma > 1 ? [-.5, .5, .7] : [-.55, .1, .85], [-.8, .35, -.25], k); }
    for (const m of e.manos || []) ik(o, 7 + m.s, 9 + m.s, 11 + m.s, m.p, m.polo || [m.s ? -4 : 4, 3, -1], m.w ?? 1), m.d && mano(o, m.s, m.d, m.pal, m.w ?? 1);
    for (const m of e.pies || []) ik(o, 19 + m.s, 21 + m.s, 23 + m.s, m.p, m.polo || [m.s ? -1 : 1, 7, 8], m.w ?? 1);
    if (e.levanta == null) { const f = qv(Gq, 16, 0, 0, 1, [0, 0, 0]), h = Math.hypot(f[0], f[2]) || 1, an = Math.atan2(-f[1], h) - .02; if (an > 0) { const q = qEje(f[2] / h, 0, -f[0] / h, -an * .45); gira(o, 3, q); gira(o, 4, q); } } // la vista al frente, no al piso
    if (e.cabeza) gira(o, 4, qEje(0, 1, 0, e.cabeza)); if (e.cabX) gira(o, 4, qEje(1, 0, 0, e.cabX));
    if (o.sac > 0) { o.sac = Math.max(0, o.sac - dt * 5); gira(o, 1, qEje(o.sx, 0, o.sz, o.sac * .5)); }
    escribe(o, e); }
  const Mw = new T.Matrix4(), q4 = new T.Quaternion(), qy = new T.Quaternion(), EY = new T.Vector3(0, 1, 0), v3 = new T.Vector3(), vv = new T.Vector3();
  function escribe(o, e) { const J = Jp[o.tipo]; let k = o.fila * N * 12;
    if (e) { if (e.q) qy.copy(e.q); else qy.setFromAxisAngle(EY, Math.PI / 2 - e.a); const Q = [qy.x, qy.y, qy.z, qy.w]; for (let i = 0; i < N; i++) { qv(Q, 0, Gp[i * 3], Gp[i * 3 + 1], Gp[i * 3 + 2], v); Gp[i * 3] = v[0] + e.x; Gp[i * 3 + 1] = v[1] + e.y; Gp[i * 3 + 2] = v[2] + e.z; qm(Gq, i * 4, Q, 0, Gq, i * 4); } guarda(o); }
    for (let i = 0; i < N; i++) { const j = i * 4, x = Gq[j], y = Gq[j + 1], z = Gq[j + 2], w = Gq[j + 3], X = J[i * 3], Y = J[i * 3 + 1], Z = J[i * 3 + 2], a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), d = 2 * (x * y + z * w), f = 1 - 2 * (x * x + z * z), g = 2 * (y * z - x * w), h = 2 * (x * z - y * w), l = 2 * (y * z + x * w), m = 1 - 2 * (x * x + y * y);
      HD[k] = a; HD[k + 1] = b; HD[k + 2] = c; HD[k + 3] = Gp[i * 3] - a * X - b * Y - c * Z; HD[k + 4] = d; HD[k + 5] = f; HD[k + 6] = g; HD[k + 7] = Gp[i * 3 + 1] - d * X - f * Y - g * Z; HD[k + 8] = h; HD[k + 9] = l; HD[k + 10] = m; HD[k + 11] = Gp[i * 3 + 2] - h * X - l * Y - m * Z; k += 12; } }
  const guarda = o => { o.G.p.set(Gp); o.G.q.set(Gq); };
  const capt = o => { o.prev = o.prev || pose(); copia(o.prev, o.po); };
  // deja la pose del muñeco como pose previa local (para levantarse sin salto)
  function deRag(o) { const g = o.G, pr = o.prev = o.prev || pose(); for (let i = 0; i < N; i++) { const p = PA[i], q = [0, 1, 2, 3].map(k => g.q[i * 4 + k]); if (p < 0) { pr.q.set(q, 0); continue; } const a = [0, 1, 2, 3].map(k => g.q[p * 4 + k]); pr.q.set(mul(qInv(a), q), i * 4); } return [g.p[0], g.p[1], g.p[2]]; }
  function hueso(o, b, m = Mw) { const g = o.G; q4.set(g.q[b * 4], g.q[b * 4 + 1], g.q[b * 4 + 2], g.q[b * 4 + 3]); return m.compose(v3.set(g.p[b * 3], g.p[b * 3 + 1], g.p[b * 3 + 2]), q4, vv.set(1, 1, 1)); }
  function marcoMano(o, s, m) { const w = MANO[o.tipo][s], g = o.G, b = 11 + s, q = mul([0, 1, 2, 3].map(i => g.q[b * 4 + i]), w.q), p = [0, 1, 2].map(i => g.p[b * 3 + i]); q4.set(...q); return m.compose(v3.set(...p), q4, vv.set(1, 1, 1)); } // z = dedos, y = palma
  function sube(L, cx, cy, cz, lodD) { // reparte en instancias
    for (const m of mallas) for (const l of m) l.geometry.instanceCount = 0;
    for (const o of L) { if (!o.vis || o.muerto) continue; const g = o.G, d = Math.hypot(g.p[0] - cx, g.p[1] - cy, g.p[2] - cz); if (d > 700) continue; const G = mallas[o.tipo][d > lodD ? 1 : 0].geometry, k = G.instanceCount; if (k >= 16) continue; G.attributes.ins.setXYZW(k, o.fila, o.tipo, 0, 0); G.attributes.col.setXYZW(k, ...o.col); G.attributes.her.setXYZW(k, ...o.her); G.instanceCount++; }
    for (const m of mallas) for (const l of m) { l.visible = l.geometry.instanceCount > 0; if (l.visible) for (const n of ['ins', 'col', 'her']) l.geometry.attributes[n].needsUpdate = true; } tHu.needsUpdate = true; }
  // punto del mundo -> punto en reposo del pecho (para manchas de sangre)
  function mancha(o, x, y, z, r) { const g = o.G, J = Jp[o.tipo]; let b = 2, bd = 1e9; for (const i of [0, 2, 4, 7, 8, 19, 20]) { const d = Math.hypot(g.p[i * 3] - x, g.p[i * 3 + 1] - y, g.p[i * 3 + 2] - z); if (d < bd) { bd = d; b = i; } } const q = qInv([0, 1, 2, 3].map(i => g.q[b * 4 + i])), d = qv(q, 0, x - g.p[b * 3], y - g.p[b * 3 + 1], z - g.p[b * 3 + 2], [0, 0, 0]); const l = lar(d), k = l > 1.3 ? 1.3 / l : 1; o.her = [J[b * 3] + d[0] * k, J[b * 3 + 1] + d[1] * k, J[b * 3 + 2] + d[2] * k, r]; }
  const golpea = (o, dx, dz, k = 1) => { o.sac = k; o.sx = dz; o.sz = -dx; };
  return { HD, grupo, nuevo, quita, anima, sube, capt, deRag, hueso, marcoMano, mancha, golpea, rehaz, mallas, mats, CL, J: Jp, libres };
}
