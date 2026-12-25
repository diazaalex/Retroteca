// TRES GOLPES 3D - luz: sol con sombras, cielo, faroles, faros, interiores, lluvia y aire. Todos los materiales usan esta base.
import * as T from './three.module.min.js';
const mk = v => ({ value: v }), V = (n, x = 0, y = -9999, z = 0) => Array.from({ length: n }, () => new T.Vector3(x, y, z));
export const conf = { cal: 1, directo: false };
export const S = { cA: mk(new T.Vector3()), cB: mk(new T.Vector3()), cSol: mk(new T.Vector3()), dSol: mk(new T.Vector3(0, 1, 0)), uNub: mk(.5), uNoche: mk(0), uCam: mk(new T.Vector3()), mSom: mk([new T.Matrix4(), new T.Matrix4()]), tSom0: mk(null), tSom1: mk(null), uTexS: mk(1 / 2048), mRef: mk(new T.Matrix4()), tRef: mk(null), uMoj: mk(0), uCorte: mk(-999), uT: mk(0), uDens: mk(.0006), aCie: mk(new T.Vector3()), aSue: mk(new T.Vector3()), tFar: mk(null), uLam: mk(V(4)), uFp: mk(V(4)), uFd: mk(V(4, 1, 0, 0)), uFi: mk(new T.Vector4()), uDes: mk(new T.Vector4(0, 0, 0, 0)), uDesC: mk(new T.Vector3(1, .7, .4)), uI0: mk(new T.Vector3(1e6, 0, 0)), uI1: mk(new T.Vector3(1e6, 0, 0)), uIL: mk(new T.Vector3()), uIK: mk(new T.Vector4(0, 0, 0, 0)), tEnv: mk(null), uEnv: mk(0), uExp: mk(1), uLlu: mk(0), tTex: mk(null), tNrm: mk(null) };
export const RUI = `float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}`;
export const CIELO = `uniform vec3 cA,cB,cSol,dSol;uniform float uNub,uNoche,uT;
vec3 fondoC(vec3 d){float y=max(d.y,0.);vec3 c=mix(cB,cA,1.-exp(-y*3.4));float s=max(dot(d,dSol),0.);return c+cSol*(.10*pow(s,5.)+.22*pow(s,40.));}
vec3 cieloC(vec3 d,int det){vec3 c=fondoC(d);
 if(d.y>.015){vec2 q=d.xz/(d.y+.14)*1.25+3.+uT*.004;float f=det>0?fbm(q):vn(q)*.55+vn(q*2.1)*.3+.05;float n=smoothstep(uNub,uNub+.30,f);float f2=det>0?fbm(q+dSol.xz*.22):f;float ilu=clamp(.62+(f-f2)*3.2,0.,1.);
  vec3 cn=mix(cA*.55+cB*.35,cB*.55+cSol*.42,ilu)*(1.-.65*uNoche);c=mix(c,cn,n*.9*smoothstep(.015,.16,d.y));}
 if(det>0&&uNoche>.5&&d.y>.05){vec2 g=vec2(atan(d.z,d.x)*160.,d.y*150.);vec2 i=floor(g);float h=h2(i);if(h>.988){float r=length(fract(g)-.5);c+=smoothstep(.22,0.,r)*(h-.988)*45.*smoothstep(.75,.45,uNub+.0);}}
 return c;}`;
export const TONO = `vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}`;
const TOM = [[6, 5], [8, 6], [14, 9]]; // muestras de sombra por calidad
export const luz = () => { const c = conf.cal; return `#define CAL ${c}
precision highp float;precision highp int;precision highp sampler2DShadow;uniform vec3 uCam;uniform mat4 mSom[2],mRef;uniform sampler2DShadow tSom0;uniform sampler2DShadow tSom1;uniform sampler2D tRef,tFar;uniform float uTexS,uMoj,uCorte,uDens,uEnv,uExp,uLlu;uniform vec3 aCie,aSue;uniform vec4 uFi,uDes,uIK;uniform vec3 uLam[4],uFp[4],uFd[4],uDesC,uI0,uI1,uIL;uniform samplerCube tEnv;
in vec3 vW,vN;layout(location=0) out vec4 sale;
${RUI}${CIELO}${TONO}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 rel(vec2 uv,vec2 h,vec3 ng){vec3 px=dFdx(vW),py=dFdy(vW);vec2 ux=dFdx(uv),uy=dFdy(uv);float de=ux.x*uy.y-ux.y*uy.x;if(abs(de)<1e-14)return ng;vec3 Tn=normalize((px*uy.y-py*ux.y)/de),Bn=normalize((py*ux.x-px*uy.x)/de);return normalize(ng+Tn*h.x+Bn*h.y);}
float somb(vec3 n){vec4 p=mSom[0]*vec4(vW+n*.22,1.);vec3 q=p.xyz*.5+.5;float a=h2(gl_FragCoord.xy)*6.283,s=0.;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
 if(all(greaterThan(q,vec3(.01)))&&all(lessThan(q,vec3(.99)))){for(int i=0;i<${TOM[c][0]};i++){float r=sqrt((float(i)+.5)/${TOM[c][0]}.),g=float(i)*2.4;s+=texture(tSom0,vec3(q.xy+R*vec2(cos(g),sin(g))*r*uTexS*2.6,q.z-.0009));}return s/${TOM[c][0]}.;}
${c ? ` p=mSom[1]*vec4(vW+n*.9,1.);q=p.xyz*.5+.5;if(any(lessThan(q,vec3(.004)))||any(greaterThan(q,vec3(.996))))return 1.;for(int i=0;i<${TOM[c][1]};i++){float r=sqrt((float(i)+.5)/${TOM[c][1]}.),g=float(i)*2.4;s+=texture(tSom1,vec3(q.xy+R*vec2(cos(g),sin(g))*r*uTexS*1.7,q.z-.0011));}return s/${TOM[c][1]}.;` : ' return 1.;'}}
vec3 faroles(vec3 n,vec3 v,float bri){if(uNoche<.02)return vec3(0);float g=texture(tFar,vW.xz/2560.).r;vec3 l=vec3(1.,.64,.32)*g*(.35+.65*max(n.y,0.))*2.6*mix(1.,.25,smoothstep(20.,60.,vW.y));
${c ? 'for(int i=0;i<4;i++){vec3 d=uLam[i]-vW;float r2=dot(d,d);if(r2>9000.)continue;float r=sqrt(r2);d/=r;float at=smoothstep(9000.,1500.,r2)/(1.+r2*.0016);l+=vec3(1.,.64,.32)*at*smoothstep(-.05,.7,d.y)*(max(dot(n,d),0.)*1.6+bri*pow(max(dot(n,normalize(d+v)),0.),70.)*9.);}' : ''}return l*uNoche;}
vec3 faros(vec3 n,vec3 v,float bri){vec3 s=vec3(0);for(int i=0;i<4;i++){if(uFi[i]<=0.)continue;vec3 d=vW-uFp[i];float r=length(d);if(r>210.)continue;d/=r;float c=smoothstep(.78,.98,dot(d,uFd[i]));if(c<=0.)continue;s+=vec3(1.,.90,.74)*uFi[i]*c*exp(-r/75.)*(.34*smoothstep(-.45,.08,dot(n,-d))+1.3*max(0.,dot(n,-d))+bri*pow(max(dot(n,normalize(v-d)),0.),60.)*5.);}return s;}
float dentro(){vec3 a=step(uI0,vW)*step(vW,uI1);return a.x*a.y*a.z;}
vec3 entorno(vec3 r,float rug){vec3 a=vec3(r.x,max(r.y,.02),r.z);vec3 c=cieloC(normalize(a),0);float ho=smoothstep(.22,-.06,r.y+.0);vec3 ciu=(aCie*.30+cSol*.05+vec3(1.,.62,.30)*uNoche*.035);c=mix(c,ciu,ho*.9);
#if CAL>1
if(uEnv>0.)c=mix(c,textureLod(tEnv,vec3(r.x,r.y,r.z),rug*6.).rgb,uEnv);
#else
c*=.62;
#endif
return c;}
vec3 ilumina(vec3 alb,vec3 n,vec3 ng,vec3 v,float rug,float met,float ao,float piel){float nl=dot(n,dSol),in0=dentro();float w=piel*.22;float dif=clamp((nl+w)/(1.+w),0.,1.);float s=dot(ng,dSol)>-w?somb(ng):0.;vec3 dc=alb*(1.-met);
 vec3 amb=mix(aSue,aCie,n.y*.5+.5);if(in0>.5){float lz=0.;vec2 c=(uI0.xz+uI1.xz)*.5,h=(uI1.xz-uI0.xz)*.25;for(int i=0;i<4;i++){vec3 L=vec3(c.x+(i%2==0?-h.x:h.x),uI1.y-1.,c.y+(i<2?-h.y:h.y))-vW;float r2=dot(L,L);lz+=max(dot(n,L/sqrt(r2)),0.)/(1.+r2*.0022);}amb=amb*.10+uIL*(.36+.10*n.y)+uIL*lz*.72;}
 vec3 l=amb*ao+cSol*mix(vec3(dif),vec3(pow(dif,.75),dif,dif),piel)*s;float bri=(1.-rug)*(1.-rug);l+=faros(n,v,0.);if(in0<.5)l+=faroles(n,v,0.);
 if(uDes.w>0.){vec3 d=uDes.xyz-vW;float r2=dot(d,d);l+=uDesC*uDes.w/(1.+r2*.012)*(.3+.7*max(dot(n,normalize(d)),0.));}
 vec3 c=dc*l;vec3 F0=mix(vec3(.04),alb,met);vec3 r=reflect(-v,n);float nv=max(dot(n,v),0.),fr=pow(1.-nv,5.);
 if(rug<.8){vec3 F=F0+(max(vec3(1.-rug),F0)-F0)*fr;vec3 en=in0>.5?uIL*(.35+.5*max(r.y,0.)):entorno(r,rug);c+=en*F*ao*mix(1.,.35,rug);}
 vec3 hv=normalize(dSol+v);float a2=max(rug*rug,.004);a2*=a2;float nh=max(dot(n,hv),0.),dd=nh*nh*(a2-1.)+1.,D=a2/(3.1416*dd*dd);float vis=.25/mix(max(nv,.1)*max(nl,.05),1.,rug*.5+.1);vec3 Fs=F0+(1.-F0)*pow(1.-max(dot(hv,v),0.),5.);c+=cSol*s*max(nl,0.)*min(D*vis,40.)*Fs*.8;
 if(rug<.7){vec3 q=faros(n,v,1.)-faros(n,v,0.);if(in0<.5)q+=(faroles(n,v,1.)-faroles(n,v,0.));c+=q*F0*4.*bri;}
 return c;}
vec3 aire(vec3 c){if(dentro()>.5)return c;vec3 d=vW-uCam;float r=length(d);d/=r;float a=1.-exp(-r*uDens*exp(-max(vW.y,0.)*.006));vec3 nie=mix(cB*.92,fondoC(normalize(vec3(d.x,max(d.y,.02),d.z))),.35)+cSol*.13*pow(max(dot(d,dSol),0.),6.);return mix(c,nie,a);}
vec3 cierra(vec3 c){c=aire(c);
#ifdef DIRECTO
c*=uExp;c=pow(aces(c),vec3(1./2.2));
#endif
return c;}
vec3 reflejo(vec2 des,float vert){
#if CAL>1
vec4 p=mRef*vec4(vW,1.);vec2 u=p.xy/p.w*.5+.5;vec3 s=vec3(0);float t=0.;float j=h2(gl_FragCoord.xy);for(int i=0;i<6;i++){float k=(float(i)-2.5+j-.5)/2.8;float w=1.-abs(k)*.7;s+=min(texture(tRef,clamp(u+des+vec2(k*.0016,k*vert),.002,.998)).rgb,vec3(5.))*w;t+=w;}return s/t;
#else
vec3 v=normalize(vW-uCam);return entorno(vec3(v.x+des.x*6.,abs(v.y),v.z+des.y*6.),.1);
#endif
}
float ola(vec2 p){return vn(p*.05+uT*.3)*1.6+vn(p*.13-uT*.4)*.7+vn(p*.38+uT*.6)*.25+vn(p*.9)*.09;}
vec3 agua3(vec3 V3,float dist){vec2 p=vW.xz;float q=.8+dist*.006;float h=ola(p);vec3 n=normalize(vec3(h-ola(p+vec2(q,0)),q*2.6,h-ola(p+vec2(0,q))));float fr=.02+.98*pow(1.-max(dot(n,V3),0.),5.);
 vec3 r=reflect(-V3,n);r.y=abs(r.y);vec3 c=mix(vec3(.010,.055,.075)*(aCie*1.9+.02)*2.,mix(cieloC(normalize(r),0),reflejo(n.xz*.10,.012),.55),fr);c+=cSol*pow(max(dot(r,dSol),0.),160.)*5.;c+=faroles(vec3(0,1,0),V3,0.)*.02;return c;}
`.replace('#define CAL', (conf.directo ? '#define DIRECTO\n' : '') + '#define CAL'); };
export const MOM = [ // día, atardecer, noche
  { a: [.055, .19, .52], b: [.42, .60, .80], s: [3.3, 2.95, 2.4], d: [-.50, .62, -.44], c: [.42, .54, .78], q: [.26, .22, .18], ex: .80, n: 0, nub: .50, dens: .00052, kb: .16, go: .10, um: 2.4, il: [.95, .88, .76] },
  { a: [.13, .17, .40], b: [1.05, .50, .26], s: [4.4, 1.95, .70], d: [-.86, .24, -.36], c: [.36, .33, .50], q: [.26, .16, .12], ex: .82, n: .35, nub: .43, dens: .00062, kb: .24, go: .28, um: 2.6, il: [1.0, .80, .56] },
  { a: [.006, .011, .032], b: [.040, .042, .075], s: [.10, .13, .22], d: [-.35, .70, .45], c: [.034, .046, .092], q: [.022, .020, .022], ex: 1.35, n: 1, nub: .48, dens: .0009, kb: .5, go: 0, um: .9, il: [.62, .47, .30] }];
export const LLUVIA = [{ a: [.20, .25, .32], b: [.40, .45, .51], s: [.35, .35, .36], c: [.40, .45, .54], q: [.20, .20, .20], nub: .12, dens: .0014, ex: .92 }, { a: [.16, .17, .24], b: [.42, .33, .32], s: [.6, .4, .28], c: [.32, .31, .40], q: [.18, .15, .15], nub: .10, dens: .0015, ex: .95 }, { a: [.012, .016, .032], b: [.050, .050, .075], s: [.03, .04, .07], c: [.036, .046, .082], q: [.024, .022, .024], nub: .10, dens: .0015, ex: 1.4 }];
