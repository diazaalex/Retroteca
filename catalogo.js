/**
 * Trabajos del juego. Cada misión es un guion: una función generadora que pone un objetivo,
 * espera a que se cumpla (yield) y sigue. El motor está en misiones.js.
 */
import { Red } from '../traffic/red.js';

const seg = (m, base, vel) => Math.round(base + m / vel);
export const MISIONES = [
  {
    id: 'reparto', tipo: 'Reparto de paquetes', nombre: 'Paquetería Veloz', letra: 'P', color: 0xff8a1f, x: -64, z: 81.2, pago: 'hasta $520', nota: 'Cuatro entregas en Nopalera contra reloj.',
    *guion(M) {
      M.necesita((v) => v && v.tipo !== 'camion', 'Súbete a un auto o moto'); let p = { x: -64, z: 77 }, total = 0; for (let i = 0; i < 4; i++) { const d = M.direccion('A', p, 70, 210), L = M.distancia(d); M.meta(d, `Entrega ${i + 1} de 4: ${d.nombre}`); M.limite(seg(L, i ? 12 : 22, 8.2)); yield () => M.llegue(); const extra = Math.round(M.queda * 1.6); total += 80 + extra; M.paga(80 + extra, `Entregado en ${d.nombre}`); p = d; } return `Ganaste $${total} repartiendo`;
    },
  },
  {
    id: 'flete', tipo: 'Entrega de mercancías', nombre: 'Flete de granos', letra: 'F', color: 0xe9c46a, x: 126, z: 517.5, pago: 'hasta $900', nota: 'Lleva la carga en camión al mercado de Nopalera sin golpearla.',
    *guion(M) {
      const v = M.prestar('camion', 118, 526, -Math.PI / 2, 0x1f8f4a); M.necesita((q) => q === v, 'Súbete al camión de la bodega'); M.meta({ x: 145, z: 512.6, r: 5 }, 'Arrima el camión a la rampa de carga'); yield () => M.llegue(); M.espera(2.6, 'Cargando costales'); yield () => M.esperado(); M.carga = 100; const d = { x: 5.4, z: 21, r: 6, nombre: 'Portales del Mercado' }; M.meta(d, 'Entrega en los Portales del Mercado, en Nopalera'); M.limite(190); yield () => M.llegue(); M.espera(2.2, 'Descargando'); yield () => M.esperado(); const n = Math.round(300 + 450 * (M.carga / 100) + M.queda * 1.5); M.paga(n); return `Carga entregada al ${Math.round(M.carga)} %: $${n}`;
    },
  },
  {
    id: 'taxi', tipo: 'Transporte de pasajeros', nombre: 'Taxi Nopalera', letra: 'X', color: 0xffe23a, x: -11, z: 66.5, pago: '$100 a $260 por viaje', nota: 'Tres pasajeros. Maneja suave: los golpes bajan la propina.',
    *guion(M) {
      M.necesita((v) => v && !v.esp.dos && v.tipo !== 'camion', 'Necesitas un auto de cuatro puertas'); let total = 0; for (let i = 0; i < 3; i++) { const o = M.direccion('A', M.j.pos, 40, 170), pers = M.persona(o); M.meta(o, `Recoge al pasajero ${i + 1} de 3 en ${o.nombre}`); M.limite(null); yield () => M.llegue(); M.subePersona(pers); M.espera(1.3, 'Sube el pasajero'); yield () => M.esperado(); M.carga = 100; const lejos = i === 2, d = lejos ? M.direccion('B', { x: 0, z: 560 }, 0, 170) : M.direccion('A', o, 110, 300), L = M.distancia(d); M.meta(d, `Llévalo a ${d.nombre}${lejos ? ', en Villa Pitahaya' : ''}`); M.limite(seg(L, 22, 7.4)); yield () => M.llegue(); M.bajaPersona(pers); const n = Math.round(60 + L * 0.16 + M.queda * 0.8 + M.carga * 0.35); total += n; M.paga(n, M.carga > 90 ? 'Gracias, muy buen viaje' : 'Llegamos, con algunos sustos'); } return `Turno terminado: $${total}`;
    },
  },
  {
    id: 'valle', tipo: 'Carrera', nombre: 'Vuelta del Valle', letra: 'C', color: 0xff3f8f, x: 9.4, z: 160, pago: '$1,000 al primero', nota: 'Carretera, bulevar y terracería contra cuatro rivales. Inscripción de $100.', cuota: 100,
    *guion(M) { return yield* carrera(M, { parrilla: [2.5, 166, 0], puntos: [[2.4, 166], [2.4, 480], [2.5, 640], [168, 641.5], [204, 641], [205, 540], [205, 300], [205, 0], [150, -1.6], [0, -1.8], [-2.4, 75], [-2.4, 150]], autos: ['sedan', 'compacto', 'suv', 'pickup'], premios: [1000, 500, 250], vel: 22.5 }); },
  },
  {
    id: 'cerro', tipo: 'Carrera', nombre: 'Circuito del Cerro', letra: 'C', color: 0xff3f8f, x: 80.8, z: -8, pago: '$700 al primero', nota: 'Dos vueltas de subidas y bajadas en Nopalera. Inscripción de $60.', cuota: 60,
    *guion(M) { const v = [[76.6, -75], [75, -148.4], [0, -148.4], [-75, -148.4], [-76.6, -75], [-75, 1.6], [0, 1.6], [75, 1.6]]; return yield* carrera(M, { parrilla: [76.6, -12, Math.PI], puntos: [[76.6, -12], ...v, ...v, [76.6, -30]], autos: ['compacto', 'sedan', 'compacto', 'suv'], premios: [700, 350, 180], vel: 17.5 }); },
  },
  {
    id: 'pizca', tipo: 'Trabajo temporal', nombre: 'Pizca de garbanzo', letra: 'J', color: 0x9bd35a, x: -12.6, z: 412, pago: 'hasta $420', nota: 'A pie: junta seis cajas en la siembra y súbelas a la pickup.',
    *guion(M) {
      const v = M.prestar('pickup', -13.2, 404, 0, 0xf4f2ec, true), cajas = M.cajas([[-34, 392], [-52, 418], [-40, 440], [-70, 396], [-84, 424], [-62, 450]]); M.limite(200); M.necesita((q) => !q, 'Bájate: este trabajo es a pie'); for (let n = 0; n < 6; n++) { M.metaCaja(cajas, `Junta una caja (${n} de 6 en la pickup)`); yield () => M.junte(cajas); M.meta({ x: -13.2, z: 400, r: 3.2, pie: true }, 'Llévala a la pickup'); yield () => M.llegue(); M.deja(v); } const n = Math.round(180 + M.queda * 1.6); M.paga(n); return `Jornal cobrado: $${n}`;
    },
  },
  {
    id: 'conos', tipo: 'Reto de conducción', nombre: 'Slalom de la Garita', letra: 'R', color: 0x35c9dc, x: -159, z: 7.4, pago: 'hasta $450', nota: 'Zigzaguea entre los conos, da la vuelta y regresa. Cada cono tirado suma 2 segundos.',
    *guion(M) {
      M.necesita((v) => v && v.tipo !== 'camion', 'Súbete a un auto o moto'); M.meta({ x: -160.5, z: -1.9, r: 4 }, 'Acomódate en la salida'); yield () => M.llegue(); const xs = [-168, -175, -182, -189, -196]; M.conos(xs.map((x) => [x, 0])); yield* M.cuenta(); M.cronometro(); const ida = xs.map((x, i) => [x, i % 2 ? 3 : -3]), vuelta = [...xs].reverse().map((x, i) => [x, i % 2 ? -3 : 3]); let k = 0; const T = [...ida, [-203.5, 0], ...vuelta, [-161, 0]];
      for (const [x, z] of T) { M.meta({ x, z, r: 2.7, pasa: true, fija: true }, `Puerta ${++k} de ${T.length}`); yield () => M.llegue(); M.s.tic(); } const t = M.reloj + M.tirados * 2, n = t < 34 ? 450 : t < 44 ? 300 : t < 60 ? 160 : 60; M.record('conos', t); M.paga(n); return `${t.toFixed(1)} s con ${M.tirados} conos tirados: $${n}`;
    },
  },
  {
    id: 'explora', tipo: 'Exploración', nombre: 'Ruta del fotógrafo', letra: 'E', color: 0xb58cff, x: -50.5, z: 645.5, pago: '$600', nota: 'Fotografía cinco vistas de las dos ciudades para la revista del palacio.',
    *guion(M) {
      const V = [['la torre del Palacio Municipal', -30, 680, 5], ['la laguna del parque', 126, 596, 5], ['el papalote de las siembras', 9.6, 352, 5], ['el cauce bajo el puente', 6, 246, 6], ['el valle desde el Mirador del Cerro', -38, -172, 6]]; let k = 0; for (const [n, x, z, r] of V) { M.meta({ x, z, r, pie: true }, `Foto ${++k} de 5: ${n}`); yield () => M.llegue(); M.foto(); M.paga(60); M.espera(0.8, 'Tomando la foto'); yield () => M.esperado(); } M.paga(300); return 'La revista publicó tus cinco fotos: $600';
    },
  },
];

/** Carrera por puntos de control contra rivales que siguen la misma ruta. */
function* carrera(M, { parrilla: [x, z, g], puntos, autos, premios, vel }) {
  M.necesita((v) => v && v.tipo !== 'camion', 'Súbete a un auto o moto'); M.meta({ x, z, r: 4.5 }, 'Acomódate en la línea de salida'); yield () => M.llegue(); M.alinear(x, z, g); M.rivales(puntos, autos, vel); yield* M.cuenta(); M.cronometro(); M.carreraOn = true;
  for (let i = 1; i < puntos.length; i++) { const [a, b] = puntos[i], fin = i === puntos.length - 1; M.meta({ x: a, z: b, r: 10, pasa: true, fija: true }, fin ? 'A la meta' : `Punto ${i} de ${puntos.length - 1}`, puntos.slice(i)); M.avance = i; yield () => M.llegue(); if (!fin) M.s.tic(); }
  const lugar = M.lugar(), n = premios[lugar - 1] ?? 0; M.carreraOn = false; M.record(M.def.id, M.reloj); if (n) M.paga(n); return lugar <= 3 ? `Llegaste en ${lugar}.º lugar: $${n}` : `Llegaste en ${lugar}.º lugar. La próxima será`;
}
void Red;

/** Tunas doradas escondidas en todo el mapa. */
export const TUNAS = [[-38.75, 37.5], [-38, -143], [-44, -172], [-142, 38], [-224, 11], [3, 233], [20, 352], [97, 489], [142, 603], [42, 777], [-60, 703], [205, 233], [152, 318], [-54, -221], [120, 112], [-150, 418]];
