/** Materiales compartidos por toda la ciudad. Lambert: iluminación barata para gama baja. */
import * as THREE from 'three';

/** Reloj global para el viento (árboles y papel picado). */
export const uViento = { value: 0 };
/** 0 de día, 1 de noche: enciende ventanas y luminarias. */
export const uNoche = { value: 0 };

/** Entorno mínimo para que los vidrios reflejen el cielo sin costo extra. */
function reflejoCielo() {
  const cara = (arriba, abajo) => {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 32);
    q.addColorStop(0, arriba); q.addColorStop(0.5, '#ffe2b8'); q.addColorStop(0.56, abajo); q.addColorStop(1, '#6b5a4c'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); return c;
  };
  const liso = (k) => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = k; g.fillRect(0, 0, 32, 32); return c; };
  const t = new THREE.CubeTexture([cara('#5fa8dc', '#a5846a'), cara('#79b6e0', '#a5846a'), liso('#4d9ad6'), liso('#6b5a4c'), cara('#6ab0de', '#9a7a62'), cara('#5fa8dc', '#a5846a')]);
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

function conViento(mat, codigo, normalFija = false) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uViento = uViento;
    // Las hojas usan la normal de la copa por ambas caras: así el árbol se ilumina como un volumen.
    if (normalFija) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
    s.vertexShader = 'uniform float uViento;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + codigo);
  };
  return mat;
}

export function crearMateriales(tx) {
  const L = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  const m = {
    asfalto: L({ map: tx.asfalto }), banqueta: L({ map: tx.banqueta }), tierra: L({ map: tx.tierra }),
    estuco: L({ map: tx.estuco }), bloque: L({ map: tx.bloque }), lamina: L({ map: tx.lamina }),
    adoquin: L({ map: tx.adoquin }), teja: L({ map: tx.teja }), letreros: L({ map: tx.letreros, emissive: 0xffffff, emissiveMap: tx.letreros, emissiveIntensity: 0.12 }), letreros2: L({ map: tx.letreros2, emissive: 0xffffff, emissiveMap: tx.letreros2, emissiveIntensity: 0.12 }),
    liso: L({}), lisoDoble: L({ side: THREE.DoubleSide }),
    vidrio: L({ envMap: reflejoCielo(), combine: THREE.MixOperation, reflectivity: 0.5 }),
    pintura: L({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    follaje: conViento(L({ side: THREE.DoubleSide }), `
      #ifdef USE_INSTANCING
        float faseV = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5;
        float altoV = max(0.0, position.y - 1.2);
        transformed.x += sin(uViento * 1.3 + faseV + position.y) * 0.018 * altoV;
        transformed.z += cos(uViento * 1.1 + faseV + position.x) * 0.014 * altoV;
      #endif`, true),
    papel: conViento(L({ side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.0 }), `
      transformed.z += sin(uViento * 2.4 + position.x * 1.7 + position.z) * 0.16 * uv.y;
      transformed.x += cos(uViento * 1.9 + position.z * 1.3) * 0.10 * uv.y;`),
  };
  // Cada ventana trae en su UV un número al azar; de noche se encienden las que pasan de 0.55
  m.vidrio.onBeforeCompile = (s) => { s.uniforms.uNoche = uNoche; s.vertexShader = 'varying float vSem;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSem = uv.x;'); s.fragmentShader = 'uniform float uNoche; varying float vSem;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNoche * step(.55, vSem) * mix(vec3(1., .62, .26), vec3(1., .86, .6), fract(vSem * 7.)) * (.55 + .5 * fract(vSem * 13.));'); };
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, 'rgba(255,214,150,.75)'); q.addColorStop(0.45, 'rgba(255,196,120,.3)'); q.addColorStop(1, 'rgba(255,180,100,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  m.charco = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); m.foco = new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true }); m.charco.userData.sinSombra = m.foco.userData.sinSombra = true;
  m.asfalto.envMap = m.vidrio.envMap; m.asfalto.combine = THREE.MixOperation; m.asfalto.reflectivity = 0;
  m.asfalto.userData.sinSombra = m.pintura.userData.sinSombra = m.adoquin.userData.sinSombra = true;
  return m;
}
