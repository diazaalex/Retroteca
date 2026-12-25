// TRES GOLPES 3D - vehículos: pintura con reflejos, vidrios, abolladuras, luces, puertas y llantas
import * as T from './three.module.min.js';
export const PAL = { 7: [.42, .018, .014], 8: [.018, .085, .30], 9: [.72, .36, .012], 10: [.60, .61, .63], 11: [.016, .022, .055], 12: [.035, .13, .055] };
export function creaAutos(json, bin, { S, luz }) {
  const at = (A, o, n, k, norm) => new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new A(bin, o, n * k), k), k, 0, norm);
  const geo = l => { const g = new T.BufferGeometry(); g.setAttribute('position', at(Uint16Array, l.p, l.nv, 3, true)); g.setAttribute('normal', at(Int8Array, l.n, l.nv, 3, true)); g.setAttribute('mt', at(Uint8Array, l.m, l.nv, 4, false)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, l.i, l.nt * 3), 1)); g.userData = l; g.boundingSphere = new T.Sphere(new T.Vector3(l.min[0] + l.esc[0] / 2, l.min[1] + l.esc[1] / 2, l.min[2] + l.esc[2] / 2), Math.hypot(...l.esc) / 2); return g; };
  const A = json.autos.map(a => ({ ...a, g: Object.fromEntries(Object.entries(a.partes).map(([k, l]) => [k, geo(l)])) })), gVol = geo(json.volante);
  const mk = v => ({ value: v }), Q = { mn: mk(new T.Vector3()), esc: mk(new T.Vector3()), uPin: mk(new T.Vector3()), uPin2: mk(new T.Vector3()), uGol: mk(Array.from({ length: 4 }, () => new T.Vector4(0, -99, 0, 0))), uLz: mk(new T.Vector4()), uSir: mk(0), uSuc: mk(0), uRoto: mk(0), uQue: mk(0), tTab: mk(null), uTab: mk(0), uAlfa: mk(1) };
  const DEF = `uniform vec3 mn,esc;uniform vec4 uGol[4];in vec4 mt;vec3 abolla(vec3 p){for(int i=0;i<4;i++){float w=uGol[i].w;if(w<=0.)continue;vec3 d=p-uGol[i].xyz;float r=length(d*vec3(1.,1.25,1.));float k=smoothstep(8.5,0.,r);p+=normalize(vec3(-uGol[i].x,-uGol[i].y*.25,-uGol[i].z*1.6))*k*w*(.75+.5*sin(p.x*2.3+p.y*3.1+p.z*1.7));}return p;}`;
  const VS = `${DEF}\nout vec3 vW,vN,vL;flat out float vK;out float vA;void main(){vec3 p=position*esc+mn;vL=p;p=abolla(p);mat4 m=modelMatrix;\n#ifdef USE_INSTANCING\nm=modelMatrix*instanceMatrix;\n#endif\nvec4 w=m*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(m)*normal);vK=mt.x;vA=mt.y/255.;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const FS = () => `${luz()}
in vec3 vL;flat in float vK;in float vA;uniform vec3 uPin,uPin2;uniform vec4 uGol[4],uLz;uniform float uSir,uSuc,uRoto,uQue,uTab,uAlfa;uniform sampler2D tTab;
float rejaV(vec2 p,float e){vec2 f=abs(fract(p*e)-.5);return smoothstep(.12,.2,max(f.x,f.y)*1.-.28);}
void main(){if(vW.y<uCorte)discard;vec3 V3=uCam-vW;float dist=length(V3);V3/=dist;vec3 ng=normalize(vN);int k=int(vK+.5);bool vid=k==3,lam=k>=18;if(k==18)k=0;if(k==19)k=11;if(!gl_FrontFacing)ng=-ng;vec3 n=ng;
float dg=0.;for(int i=0;i<4;i++)if(uGol[i].w>0.)dg=max(dg,smoothstep(9.,2.,length(vL-uGol[i].xyz))*min(1.,uGol[i].w));if(dg>.02&&!vid){vec3 fn=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(fn,ng)<0.)fn=-fn;n=normalize(mix(ng,fn,dg*.85));}
vec3 alb=vec3(.02);float rug=.55,met=0.,ao=vA;vec3 emi=vec3(0);float ruG=h2(floor(vL.xy*9.)+floor(vL.z*9.));
if(lam&&!gl_FrontFacing&&uAlfa<.5){alb=vec3(.20,.195,.185);rug=.95;}else if(k==0||k==11){alb=k==0?uPin:uPin2;rug=.24;float fl=h2(floor(vL.xz*90.)+floor(vL.y*90.));alb*=.92+.16*fl*smoothstep(60.,10.,dist);float sc=smoothstep(.55,.9,vn(vL.xy*2.2+vL.z)+dg*.5)*dg;alb=mix(alb,vec3(.22),sc);rug=mix(rug,.6,max(sc,dg*.5));}
else if(k==1){alb=vec3(.62);met=1.;rug=.16;}else if(k==2){alb=vec3(.034);rug=.62;}
else if(k==4){float fr=.5+.5*sin(vL.z*9.);alb=vec3(.55);met=.6;rug=.12;emi=vec3(1.,.92,.78)*uLz.x*(2.4+fr);}
else if(k==5){alb=vec3(.20,.008,.006);rug=.14;float ce=.6+.4*sin(vL.y*14.)*sin(vL.z*14.);emi=vec3(1.,.03,.015)*(uLz.x*.45+uLz.y*2.6)*ce;}
else if(k==6){alb=vec3(.075,.070,.066)*(.8+.35*vn(vL.xz*5.));rug=.9;}else if(k==7){alb=vec3(.016);rug=.86;}
else if(k==8){alb=vec3(.42);met=1.;rug=.30;}else if(k==9){vec2 q=vec2(vL.z/2.13+.5,(vL.y-floor(vL.y))*1.);alb=vec3(.72);rug=.5;float t=step(.12,q.x)*step(q.x,.88)*step(.45,h2(floor(vec2(q.x*7.,3.+uQue*.01))+uQue))*step(.2,fract(q.x*7.))*step(fract(q.x*7.),.85);alb=mix(alb,vec3(.03,.06,.05),t*.9);}
else if(k==10){alb=vec3(.5,.16,.01);rug=.18;emi=vec3(1.,.36,.02)*uLz.z*2.;}
else if(k==12){alb=vec3(.3,.01,.01);rug=.15;emi=vec3(1.,.02,.02)*(uSir>0.&&fract(uT*2.2)<.5?9.:.12);}else if(k==13){alb=vec3(.01,.03,.3);rug=.15;emi=vec3(.03,.12,1.)*(uSir>0.&&fract(uT*2.2)>=.5?11.:.12);}
else if(k==14){alb=vec3(.50,.50,.49);rug=.55;alb*=.85+.2*vn(vL.xy*.7);}else if(k==15){alb=vec3(.01);rug=.3;if(uTab>.5){vec3 q=vL;vec2 u=vec2((q.z-uGol[0].x*0.),q.y);}}
else if(k==16){alb=vec3(.012);rug=.45;alb+=vec3(.05)*rejaV(vL.zy,2.2);}else if(k==17){alb=vec3(.75,.55,.10);rug=.4;emi=vec3(1.,.72,.25)*uLz.w*1.1;}
if(k!=3&&k!=4&&k!=5&&k!=12&&k!=13&&k!=6){float su=uSuc*smoothstep(5.5,1.2,vL.y)*(.35+.65*vn(vL.xy*1.4))+uSuc*.10;alb=mix(alb,vec3(.11,.085,.06),su*.8);rug=mix(rug,.9,su);}
if(uQue>9000.){alb=mix(vec3(.012),vec3(.10,.045,.02),vn(vL.xy*1.3+vL.z)*.6);rug=.92;met=0.;emi=vec3(0);}
if(uMoj>0.&&!vid)rug=mix(rug,.12,uMoj*.6*max(0.,n.y));
if(vid){float nv=abs(dot(n,V3)),fr=pow(1.-nv,5.);vec3 r=reflect(-V3,n);bool in0=dentro()>.5;vec3 en=in0?uIL*.25:entorno(r,.03);float F=.045+.95*fr;vec3 c=en*F;float s=dot(ng,dSol)>0.?somb(ng):0.;c+=cSol*s*pow(max(dot(r,dSol),0.),400.)*10.;float a=clamp(F+.40,0.,1.);
 if(uRoto>0.){vec2 q=vL.xy*vec2(1.,1.)+vL.z*.7;float e=1e9;for(int i=0;i<3;i++){vec2 o=vec2(h2(vec2(float(i),uQue))*14.-7.,6.+h2(vec2(uQue,float(i)))*2.);vec2 d=q-o;float an=atan(d.y,d.x)*9.;float l=length(d);e=min(e,min(abs(sin(an+vn(vec2(l*3.,float(i)))*3.))*l*.25,abs(fract(l*.8)-.5)*1.2+l*.12));}float gr=smoothstep(.06,.0,e)*uRoto;c+=gr*(aCie*.8+cSol*.12+.01);a=max(a,gr*.8);}
 if(uLlu>0.){vec2 g=vec2(vL.x+vL.z*2.,vL.y*3.-vL.z)*4.6;float d=step(.8,h2(floor(g)+floor(uT*.7+h2(floor(g))*5.)));float l=length(fract(g)-.5);c+=aCie*.9*d*smoothstep(.26,.12,l)*(.35+.65*smoothstep(.0,.16,l))*uLlu*.6;a=max(a,d*smoothstep(.3,.2,l)*.35);}
 if(uAlfa>.5)a=1.;c+=uAlfa>.5?vec3(.012,.014,.018):vec3(0.);sale=vec4(cierra(c)*1.,a);
#ifndef DIRECTO
 sale.rgb=mix(sale.rgb,sale.rgb,1.);
#endif
 return;}
vec3 c=ilumina(alb,n,ng,V3,rug,met,ao,0.);if((k==0||k==11)&&(!lam||gl_FrontFacing||uAlfa>.5)){float fr=pow(1.-max(dot(n,V3),0.),5.);vec3 r=reflect(-V3,n);if(uQue<=9000.&&dentro()<.5)c+=entorno(r,.06)*(.035+.5*fr)*ao*(1.-dg*.6)*(1.-uSuc*.5);}
sale=vec4(cierra(c+emi),1.);}`;
  const mat = o => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...S, ...Q }, vertexShader: VS, fragmentShader: FS(), side: T.DoubleSide, ...o });
  const mBody = mat({}), mVid = mat({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), mProf = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: Q, vertexShader: `${DEF}\nvoid main(){vec4 p=vec4(abolla(position*esc+mn),1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}`, fragmentShader: 'precision mediump float;out vec4 o;void main(){o=vec4(1.);}' });
  const rehaz = () => { for (const m of [mBody, mVid]) { m.fragmentShader = FS(); m.needsUpdate = true; } };
  const NEU = Array.from({ length: 4 }, () => new T.Vector4(0, -99, 0, 0));
  function pone(m, o, l, vid) { Q.mn.value.set(...l.min); Q.esc.value.set(...l.esc); if (o) { Q.uPin.value.set(...o.pin); Q.uPin2.value.set(...o.pin2); Q.uGol.value = o.gol; Q.uLz.value.copy(o.lz); Q.uSir.value = o.sir; Q.uSuc.value = o.suc; Q.uRoto.value = o.roto; Q.uQue.value = o.ruina ? 9999 : o.id % 977; } else { Q.uGol.value = NEU; Q.uSuc.value = .25; Q.uQue.value = 1; Q.uLz.value.set(0, 0, 0, 0); } Q.uAlfa.value = vid; m.uniformsNeedUpdate = true; }
  const grupo = new T.Group(), malla = (g, m, o, vid) => { const q = new T.Mesh(g, m); q.onBeforeRender = (r, s, c, ge, ma) => pone(ma, o, g.userData, vid); q.userData.prof = mProf; q.userData.auto = 1; return q; };
  // llantas en instancias
  const RU = A.map(a => { const m = new T.InstancedMesh(a.g.R, mBody, 64); m.count = 0; m.frustumCulled = false; m.onBeforeRender = (r, s, c, g, ma) => pone(ma, null, a.g.R.userData, 0); m.userData.prof = mProf; m.userData.auto = 1; grupo.add(m); return m; });
  function nuevo(tipo, pal, id) { const a = A[tipo], g = new T.Group(), o = { tipo, id, g, a, info: a.info, pin: tipo === 1 ? [.72, .36, .012] : tipo === 2 ? [.016, .022, .055] : tipo === 7 ? [.10, .11, .12] : PAL[pal] || PAL[7], pin2: tipo === 2 ? [.62, .62, .63] : tipo === 7 ? [.55, .30, .02] : tipo === 4 ? [.62, .62, .62] : tipo === 6 ? [.55, .53, .48] : [.6, .6, .6], gol: Array.from({ length: 4 }, () => new T.Vector4(0, -99, 0, 0)), ng: 0, lz: new T.Vector4(), sir: 0, suc: .10 + (id % 7) * .05, roto: 0, ruina: false, pu: 0, giro: 0, vol: 0 };
    o.B = malla(a.g.B, mBody, o, 0); o.I = malla(a.g.I, mBody, o, 0); o.V = malla(a.g.V, mVid, o, 0); o.L = malla(a.g.L, mBody, o, 1); o.P = new T.Group(); const bi = a.info.bis, u = 1 / .15; o.P.position.set(bi[0] * u, 0, -bi[1] * u); o.p1 = malla(a.g.P, mBody, o, 0); o.p2 = malla(a.g.PV, mVid, o, 0); for (const q of [o.p1, o.p2]) { q.position.set(-bi[0] * u, 0, bi[1] * u); o.P.add(q); } o.W = new T.Group(); o.W.position.set(a.info.vol[0] * u, a.info.vol[2] * u, -a.info.vol[1] * u); o.w1 = malla(gVol, mBody, o, 0); o.W.rotation.z = -.42; o.W.add(o.w1); o.V.renderOrder = 5; o.p2.renderOrder = 5;
    o.B.userData.nosom = o.I.userData.nosom = 1; o.L.userData.som = 1; g.add(o.B, o.I, o.V, o.P, o.W, o.L); grupo.add(g); return o; }
  function quita(o) { grupo.remove(o.g); }
  function color(o, pal) { if (![1, 2, 7].includes(o.tipo)) o.pin = PAL[pal] || PAL[7]; }
  function golpe(o, x, y, z, w) { const g = o.gol, k = o.ng++ % 4; for (const q of g) if (Math.hypot(q.x - x, q.z - z) < 4 && q.w > 0) { q.w = Math.min(1.7, q.w + w * .5); o.ng--; return; } g[k].set(x, y, z, Math.min(1.4, w)); }
  const repara = o => { o.gol.forEach(q => q.set(0, -99, 0, 0)); o.ng = 0; o.roto = 0; };
  const m4 = new T.Matrix4(), mr = new T.Matrix4(), e = new T.Euler(), v = new T.Vector3(), U1 = 1 / .15;
  function inicia() { for (const m of RU) m.count = 0; }
  // coloca; det: con detalle (cerca)
  function pon(o, det, dirF, giro, sus) { o.det = det; o.B.visible = o.I.visible = o.V.visible = o.W.visible = det; o.P.visible = det; o.L.visible = true; o.L.userData.solo = det; o.P.rotation.y = o.pu; o.w1.rotation.x = o.vol; o.g.updateMatrixWorld(true);
    const m = RU[o.tipo], f = o.info, R = f.r * U1; for (let i = 0; i < 4; i++) { if (m.count >= 64) break; const F = i < 2, l = i & 1 ? 1 : -1, x = f.eje[F ? 0 : 1] * U1, z = l * (f.via - .02) * U1; e.set(0, (F ? -dirF : 0) + (l > 0 ? Math.PI : 0), 0); mr.makeRotationFromEuler(e); m4.makeRotationZ(l > 0 ? giro : -giro); mr.multiply(m4); mr.setPosition(x, R + (sus ? sus[i] : 0), z); m4.multiplyMatrices(o.base || o.g.matrixWorld, mr); m.setMatrixAt(m.count++, m4); } }
  function fin() { for (const m of RU) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } }
  return { pone, mProf, grupo, nuevo, quita, color, golpe, repara, inicia, pon, fin, rehaz, A, U1, mBody, mVid };
}
