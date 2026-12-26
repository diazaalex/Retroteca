/**
 * Trazo del mundo: dos ciudades ficticias, las carreteras que las unen y el relieve.
 * Es la "verdad" del mapa: la usan la geometría, la física, el tráfico y el minimapa.
 *
 *   Nopalera         (zona A, inspirada en Nogales): cerros, escalinatas, garita. z de -236 a 155
 *   Villa Pitahaya   (zona B, inspirada en Navojoa): valle plano, bulevares, campo. z de 475 a 836
 *
 * Ejes: X crece al este, Z crece al sur, Y es altura. Unidades en metros.
 */
import { lim, suave } from '../util.js';

export const LADO = 150;                       // media ciudad de Nopalera
export const LIMITES = { x0: -236, x1: 236, z0: -236, z1: 836 };
export const ALTO_BANQUETA = 0.16, ANCHO_BANQUETA = 2.6, RADIO_ESQUINA = 3.2;

const calle = (eje, lista) => lista.map(([p, ancho, nombre]) => ({ [eje]: p, ancho, nombre }));
export const CALLES_X = calle('x', [[-150, 9, 'Calle Sahuaro'], [-75, 9, 'Calle Pitahaya'], [0, 14, 'Av. del Desierto'], [75, 9, 'Calle Palo Fierro'], [150, 9, 'Calle Mezquite']]);
export const CALLES_Z = calle('z', [[-150, 8, 'Calle Mirador'], [-75, 9, 'Calle La Loma'], [0, 11, 'Calle Cobre'], [75, 9, 'Calle Algodón'], [150, 9, 'Calle Río Seco']]);
const X_B = calle('x', [[-168, 10, 'Calle Garambullo'], [-84, 10, 'Calle Huizache'], [0, 18, 'Blvd. Pitahaya'], [84, 10, 'Calle Torote'], [168, 10, 'Calle Guayacán']]);
const Z_B = calle('z', [[480, 10, 'Calle Siembra'], [560, 10, 'Calle Trigo'], [640, 16, 'Blvd. Valle'], [720, 10, 'Calle Cártamo'], [800, 10, 'Calle Garbanzo']]);

export const CIUDADES = [
  { id: 'A', nombre: 'Nopalera', X: CALLES_X, Z: CALLES_Z, pasoX: 75, pasoZ: 75, base: 0, placa: 0, colonias: (x, z) => (z < -75 ? 'Colonia El Cerro' : z < 0 ? 'Colonia La Loma' : 'Colonia Algodonera') },
  { id: 'B', nombre: 'Villa Pitahaya', X: X_B, Z: Z_B, pasoX: 84, pasoZ: 80, base: 100, placa: 10, colonias: (x, z) => (z < 640 ? (x < 0 ? 'Colonia Los Pinos' : 'Colonia El Trigal') : x < 0 ? 'Colonia Centro' : 'Colonia Deportiva') },
];
for (const c of CIUDADES) {
  c.x0 = c.X[0].x; c.x1 = c.X[4].x; c.z0 = c.Z[0].z; c.z1 = c.Z[4].z; c.manzanas = [];
  for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) c.manzanas.push({ ciudad: c, id: c.base + f * 4 + k, col: k, fila: f, x0: c.X[k].x + c.X[k].ancho / 2, x1: c.X[k + 1].x - c.X[k + 1].ancho / 2, z0: c.Z[f].z + c.Z[f].ancho / 2, z1: c.Z[f + 1].z - c.Z[f + 1].ancho / 2 });
}
export const MANZANAS = CIUDADES.flatMap((c) => c.manzanas);

/** Vías fuera de las ciudades: rectángulos alineados a los ejes. */
export const VIAS = [
  { id: 'sur', nombre: 'Carretera del Valle', eje: 'x', c: 0, a: 154.5, b: 475, ancho: 14, pavimento: true },
  { id: 'oeste', nombre: 'Camino a la Garita', eje: 'z', c: 0, a: -262, b: -154.5, ancho: 11, pavimento: true },
  { id: 'este', nombre: 'Salida al Este', eje: 'z', c: 0, a: 154.5, b: 209, ancho: 11, pavimento: true },
  { id: 'rural', nombre: 'Camino de las Siembras', eje: 'x', c: 205, a: 5.5, b: 644, ancho: 8, pavimento: false },
  { id: 'rural2', nombre: 'Camino de las Siembras', eje: 'z', c: 640, a: 173, b: 201, ancho: 8, pavimento: false },
];
export const PUENTE = { z0: 206, z1: 260, y: 0.03 };

/* ---------- Relieve ---------- */

// Perfil norte-sur del cerro de Nopalera: [z, altura]. Los tramos casi planos son las calles.
const PERFIL = [[-300, 74], [-236, 52], [-192, 34], [-157, 22], [-143, 21.4], [-128, 18.6], [-96, 10.4], [-82, 7.4], [-68, 7], [-54, 5], [-24, 0.7], [-8, 0], [300, 0]];
const TANG = PERFIL.map((p, i) => {
  if (i === 0 || i === PERFIL.length - 1) return 0;
  const a = (p[1] - PERFIL[i - 1][1]) / (p[0] - PERFIL[i - 1][0]), b = (PERFIL[i + 1][1] - p[1]) / (PERFIL[i + 1][0] - p[0]);
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
});
function perfil(z) {
  if (z >= -8) return 0; let i = 0; while (i < PERFIL.length - 2 && z > PERFIL[i + 1][0]) i++;
  const [z0, h0] = PERFIL[i], [z1, h1] = PERFIL[i + 1], d = z1 - z0, t = lim((z - z0) / d, 0, 1), t2 = t * t, t3 = t2 * t;
  return h0 * (2 * t3 - 3 * t2 + 1) + TANG[i] * d * (t3 - 2 * t2 + t) + h1 * (3 * t2 - 2 * t3) + TANG[i + 1] * d * (t3 - t2);
}
/** Centro del cauce del Río Seco. */
export const cauce = (x) => 233 + 9 * Math.sin(x * 0.02);

/** Altura del terreno natural (sin banquetas ni puente) en cualquier punto. */
export function terreno(x, z) {
  let h = z < -8 ? perfil(z) * (1 + 0.13 * Math.sin(x * 0.019 + 0.9)) : 0; const ax = Math.abs(x);
  // Lomas a los lados de Nopalera; se aplanan junto a las carreteras y desaparecen hacia el valle.
  if (ax > 158 && z < 205) h += suave(158, 250, ax) * suave(9, 46, Math.abs(z)) * (1 - suave(110, 205, z)) * (x > 0 && z > -6 ? suave(7, 30, Math.abs(x - 205)) : 1) * (13 + 8 * Math.sin(x * 0.034 + 1.3) * Math.cos(z * 0.029) + 3 * Math.sin(x * 0.09 + z * 0.07));
  if (z > 180) {
    // Cauce seco: hondo en el campo, tendido donde cruza el camino rural (vado)
    const d = Math.abs(z - cauce(x)); if (d < 24) h -= 4.6 * (1 - suave(7, 21, d)) * (0.32 + 0.68 * suave(6, 26, Math.abs(x - 205)));
    // Bordo del valle, solo en la orilla del mapa
    const orilla = Math.max(suave(218, 262, ax), suave(818, 860, z)); if (orilla > 0) h += orilla * suave(180, 260, z) * (12 + 5 * Math.sin(x * 0.05 + z * 0.041) + 3 * Math.sin(z * 0.11));
  }
  return h;
}

/* ---------- Consultas ---------- */

export function ciudadEn(x, z, m = 0) { for (const c of CIUDADES) if (x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m) return c; return null; }
export function manzanaEn(x, z) {
  const c = ciudadEn(x, z); if (!c) return null;
  const m = c.manzanas[lim(Math.floor((z - c.z0) / c.pasoZ), 0, 3) * 4 + lim(Math.floor((x - c.x0) / c.pasoX), 0, 3)]; if (x < m.x0 || x > m.x1 || z < m.z0 || z > m.z1) return null;
  const dx = Math.max(m.x0 + RADIO_ESQUINA - x, x - (m.x1 - RADIO_ESQUINA), 0), dz = Math.max(m.z0 + RADIO_ESQUINA - z, z - (m.z1 - RADIO_ESQUINA), 0); return dx * dx + dz * dz <= RADIO_ESQUINA * RADIO_ESQUINA ? m : null;
}
export function viaEn(x, z, m = 0) { for (const v of VIAS) { const t = v.eje === 'x' ? x : z, u = v.eje === 'x' ? z : x; if (Math.abs(t - v.c) < v.ancho / 2 + m && u > v.a - m && u < v.b + m) return v; } return null; }
/** Superficie firme: calles, banquetas y carreteras. */
export function pavimentado(x, z) { if (ciudadEn(x, z, 5)) { const m = manzanaEn(x, z); if (!m) return true; return Math.min(x - m.x0, m.x1 - x, z - m.z0, m.z1 - z) < 3 || !!m.firme; } const v = viaEn(x, z); return !!v && v.pavimento; }

/** Topes (reductores de velocidad): se dibujan y también se sienten al caminar y manejar. */
export const TOPES = [
  { eje: 'x', x: 0, z: 32, ancho: 14 }, { eje: 'x', x: -75, z: 36, ancho: 9 }, { eje: 'x', x: 75, z: 40, ancho: 9 }, { eje: 'x', x: 0, z: 112, ancho: 14 },
  { eje: 'z', x: -38, z: 75, ancho: 9 }, { eje: 'z', x: 38, z: 0, ancho: 11 }, { eje: 'z', x: -38, z: 0, ancho: 11 }, { eje: 'z', x: 38, z: 75, ancho: 9 },
  { eje: 'x', x: -84, z: 680, ancho: 10 }, { eje: 'z', x: -42, z: 720, ancho: 10 }, { eje: 'z', x: 42, z: 560, ancho: 10 }, { eje: 'x', x: 84, z: 520, ancho: 10 },
];
const ALTO_TOPE = 0.09, MEDIO_TOPE = 0.55;
/** Altura real del suelo donde se pisa: terreno + banqueta o tope. */
export function suelo(x, z) {
  let h = terreno(x, z); if (manzanaEn(x, z)) return h + ALTO_BANQUETA; if (!ciudadEn(x, z)) return h;
  for (const t of TOPES) { const a = t.eje === 'x' ? z - t.z : x - t.x; if (a > MEDIO_TOPE || a < -MEDIO_TOPE) continue; const b = t.eje === 'x' ? x - t.x : z - t.z; if (Math.abs(b) < t.ancho / 2) { h += ALTO_TOPE * Math.cos((a / MEDIO_TOPE) * Math.PI / 2); break; } }
  return h;
}

/* ---------- Lugares con nombre ---------- */

const L = (id, nombre, x0, x1, z0, z1) => ({ id, nombre, x0, x1, z0, z1 });
/** Zonas que el jugador puede descubrir. La primera que contenga el punto gana. */
export const LUGARES = [
  L('plaza', 'Plaza Nopalera', -70, -7, 5, 70), L('templo', 'Templo de San Isidro', -146, -80, 5, 70), L('portales', 'Portales del Mercado', 7, 30, 5, 70), L('tianguis', 'Tianguis de la Pitahaya', 80, 146, 5, 70),
  L('gas', 'Gasolinera del Desierto', 7, 70, 80, 146), L('taller', 'Taller y Cancha', 80, 146, 80, 146), L('escalinata', 'Escalinata de la Loma', -45, -31, -146, -80), L('mirador', 'Mirador del Cerro', -50, -20, -186, -163),
  L('garita', 'Garita Nopalera', -236, -168, -30, 30), L('puente', 'Puente del Río Seco', -12, 12, 206, 260), L('siembras', 'Siembras del Valle', 14, 196, 268, 470), L('vado', 'Vado del Río Seco', 190, 222, 210, 256),
  L('agencia', 'Autos El Valle', 9, 79, 485, 555), L('comercial', 'Plaza Pitahaya', 9, 79, 565, 632), L('parque', 'Parque de los Garambullos', 89, 163, 565, 632), L('palacio', 'Palacio Municipal', -79, -9, 648, 715), L('estadio', 'Estadio Los Tuneros', 9, 79, 725, 795), L('bodega', 'Bodega de Granos', 89, 163, 485, 555),
];
/** Nombre de la calle, lugar o colonia en un punto, para la pantalla. */
export function nombreZona(x, z) {
  for (const l of LUGARES) if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1) return l; const v = viaEn(x, z, 4); if (v) return v;
  const c = ciudadEn(x, z, 5); if (c) { for (const k of c.X) if (Math.abs(x - k.x) < k.ancho / 2 + 2.5) return k; for (const k of c.Z) if (Math.abs(z - k.z) < k.ancho / 2 + 2.5) return k; return { nombre: c.colonias(x, z) }; }
  if (z < -LADO) return { nombre: 'Cerro de la Letra' }; if (z > 200 && z < 266) return { nombre: 'Río Seco' }; return { nombre: z < 200 ? 'Afueras de Nopalera' : 'Valle Agrícola' };
}

/** Cruces con semáforo: [ciudad, columna, fila]. En los demás se hace alto. */
export const SEMAFOROS = [['A', 1, 2], ['A', 2, 2], ['A', 3, 2], ['A', 2, 3], ['B', 2, 0], ['B', 2, 1], ['B', 1, 2], ['B', 2, 2], ['B', 3, 2], ['B', 2, 3]];
export const haySemaforo = (id, i, j) => SEMAFOROS.some((s) => s[0] === id && s[1] === i && s[2] === j);
