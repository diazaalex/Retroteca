/**
 * Configuración del juego: presets de calidad, opciones del jugador y guardado.
 * Todo lo que aparece en el menú "Configuración" vive aquí.
 */
const CLAVE = 'rumbo-sonora/config-v1';

/** Presets pensados para equipos de gama baja, media y alta. */
export const PRESETS = {
  baja:  { sombras: 'bajas',  distancia: 250, resolucion: 0.75, detalle: 0.7 },
  media: { sombras: 'medias', distancia: 340, resolucion: 1,    detalle: 1 },
  alta:  { sombras: 'altas',  distancia: 460, resolucion: 1.5,  detalle: 1.5 },
};

export const SOMBRAS = {
  apagadas: { mapa: 0,    radio: 0 },
  bajas:    { mapa: 1024, radio: 34 },
  medias:   { mapa: 2048, radio: 48 },
  altas:    { mapa: 4096, radio: 75 },
};

const INICIAL = {
  camara: 'tercera',
  calidad: 'auto',        // auto | baja | media | alta | propia
  sombras: 'medias',
  distancia: 340,         // metros de distancia de dibujado
  resolucion: 1,          // píxeles de render por píxel CSS
  detalle: 1,             // multiplica las distancias de LOD
  resolucionAuto: true,   // baja la resolución sola si faltan FPS
  limiteFps: 0,           // 0 = sin límite
  verFps: false,
  sensibilidad: 1,
  invertirY: false,
  trafico: 1,             // densidad de autos (0 = calles vacías)
  peatones: 1,
  volumen: 0.7,
  musica: true,           // radio del auto
  reflejos: true,         // asfalto mojado que refleja
  camaraAsistida: false,  // la cámara se acomoda sola detrás del personaje
};

export const config = { ...INICIAL };
const oyentes = new Set();

/** Adivina la gama del equipo por el nombre de la tarjeta gráfica. */
function detectarGama(gl) {
  let gpu = '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch { /* algunos navegadores lo ocultan */ }
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'baja';
  if (/intel/i.test(gpu)) return /iris|arc|xe\b/i.test(gpu) ? 'media' : 'baja';
  if (/mali|adreno|powervr/i.test(gpu)) return 'baja';
  return 'media';
}

export function cargarConfig(gl, tactil) {
  let guardada = null;
  try { guardada = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* sin almacenamiento */ }
  if (tactil) config.camaraAsistida = true;
  if (guardada && typeof guardada === 'object') {
    for (const k of Object.keys(INICIAL)) if (typeof guardada[k] === typeof INICIAL[k]) config[k] = guardada[k];
  }
  if (!SOMBRAS[config.sombras]) config.sombras = INICIAL.sombras;
  config.gamaDetectada = detectarGama(gl);
  if (config.calidad === 'auto') Object.assign(config, PRESETS[config.gamaDetectada]);
}

export function guardarConfig() {
  try {
    const datos = {};
    for (const k of Object.keys(INICIAL)) datos[k] = config[k];
    localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch { /* el juego funciona igual sin guardar */ }
}

/** Cambia una opción, avisa a los módulos interesados y guarda. */
export function ponerOpcion(clave, valor) {
  if (clave === 'calidad') {
    config.calidad = valor;
    const preset = PRESETS[valor === 'auto' ? config.gamaDetectada : valor];
    if (preset) Object.assign(config, preset);
  } else {
    config[clave] = valor;
    if (clave in PRESETS.baja) config.calidad = 'propia';
  }
  guardarConfig();
  for (const f of oyentes) f(config);
}

export function alCambiarConfig(f) { oyentes.add(f); }
