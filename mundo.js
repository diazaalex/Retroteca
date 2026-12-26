/**
 * Arma la ciudad por sectores. Lo cercano se construye primero (carga progresiva) y cada
 * sector tiene dos capas: "base" (muros y calles) y "detalle" (rejas, marcos, mercancía),
 * que se prenden y apagan según la distancia.
 */
import * as THREE from 'three';
import { Constructor } from './constructor.js';
import { Colisiones } from './colisiones.js';
import { Instancias } from './instancias.js';
import { crearTexturas } from './texturas.js';
import { crearMateriales, uNoche, uViento } from './materiales.js';
import { registrarModelos } from './modelos.js';
import { Palomas } from './palomas.js';
import { CIUDADES, MANZANAS, LIMITES, ALTO_BANQUETA, suelo } from './trazo.js';
import * as Calles from './calles.js';
import { Obra, casa, comercio, hotel, portales, lotificar } from './edificios.js';
import * as Lugares from './lugares.js';
import { VILLA, PISOS_VILLA, garaje, residencial } from './villa.js';
import * as Campo from './campo.js';
import { Cielo } from './cielo.js';
import { config } from '../config.js';
import { azar, TAU } from '../util.js';

const TIERRA = ['tierra', 0xd9b48a, 9], CEMENTO = ['banqueta', 0xd9d0c0, 3.4], ADOQUIN = ['adoquin', 0xffffff, 4], PASTO = ['tierra', 0x7f9a4a, 7], PISO = { cemento: CEMENTO, adoquin: ADOQUIN, pasto: PASTO };

export class Mundo {
  constructor(escena) {
    this.escena = escena; this.col = new Colisiones(); this.marcas = []; this.sectores = [];
    const n = CIUDADES.map((c) => [...c.X, ...c.Z].map((k) => k.nombre)), tx = crearTexturas(...n, config.gamaDetectada === 'baja' ? 0.5 : 1);
    this.mat = crearMateriales(tx); this.inst = new Instancias(escena); registrarModelos(this.inst, this.mat); this.cielo = new Cielo(escena, tx);
  }

  /** Lista de piezas del mundo: cada una sabe dónde está y cómo construirse. */
  _plan() {
    const p = [], add = (x, z, f) => p.push({ x, z, f });
    for (const m of MANZANAS) add((m.x0 + m.x1) / 2, (m.z0 + m.z1) / 2, () => this._manzana(m));
    add(0, 40, () => this._suelto((o) => Calles.construirExtras(o.b), 0, 75, 90)); add(0, 60, () => { const c = Lugares.mobiliarioUrbano(this._obra(), this.inst, this.col); this.cables = c; this.escena.add(c); });
    add(-38, -170, () => this._suelto((o) => { Lugares.mirador(o); Lugares.escalinata(o, -27.8, -25.2, -155.5, -180.8, [1]); }, -40, -170)); add(20, -210, () => this._suelto((o) => Lugares.letraDelCerro(o), 20, -210, 60)); add(-214, 0, () => this._suelto((o) => Lugares.garita(o, this.inst), -212, 0));
    add(0, 640, () => Lugares.mobiliarioB(this.inst, this.col)); add(0, 233, () => this._suelto((o) => { Campo.puente(o, this.col); Campo.detallesCampo(o, this.inst, this.col); }, 0, 290, 60)); Campo.PARCELAS.forEach((q, i) => add((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, () => this._suelto((o) => Campo.parcela(o, q, i), (q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2)));
    add(0, 330, () => this._suelto((o) => Calles.construirCarreteras(o.b), 0, 330, 1e4)); add(200, 200, () => this._suelto((o) => Lugares.afueras(o, this.inst, this.col), 0, 300, 1e4));
    // Terreno: todo lo que no es ciudad, en cuadros
    const A = CIUDADES[0], B = CIUDADES[1], x0 = LIMITES.x0 - 26, x1 = LIMITES.x1 + 26, ea = 3.9, eb = 4.4, t = (a, b, c, d, q) => add((a + b) / 2, (c + d) / 2, () => this._suelto((o) => Calles.construirTerreno(o.b, a, b, c, d, q), (a + b) / 2, (c + d) / 2, 1e4, true));
    const bandas = (za, zb, xs, q, n) => { for (let i = 0; i < n; i++) for (let k = 0; k < xs.length - 1; k++) t(xs[k], xs[k + 1], za + ((zb - za) * i) / n, za + ((zb - za) * (i + 1)) / n, q); };
    bandas(LIMITES.z0 - 26, A.z0 - ea, [x0, A.x0 - ea, 0, A.x1 + ea, x1], 6.5, 1); bandas(A.z0 - ea, A.z1 + ea, [x0, A.x0 - ea], 6.5, 2); bandas(A.z0 - ea, A.z1 + ea, [A.x1 + ea, x1], 6.5, 2); bandas(A.z1 + ea, B.z0 - eb, [x0, -90, 0, 90, x1], 6.5, 4); bandas(B.z0 - eb, B.z1 + eb, [x0, B.x0 - eb], 9, 3); bandas(B.z0 - eb, B.z1 + eb, [B.x1 + eb, x1], 9, 3); bandas(B.z1 + eb, LIMITES.z1 + 26, [x0, 0, x1], 8, 1);
    return p;
  }
  /**
   * Carga progresiva: primero lo que rodea al jugador (con barra de avance) y el resto
   * de fondo, una pieza a la vez, mientras ya se está jugando.
   */
  async construir(foco, avance, ceder) {
    const plan = this._plan(), d = (a) => (a.x - foco.x) ** 2 + (a.z - foco.z) ** 2; plan.sort((a, b) => d(a) - d(b));
    const cerca = plan.filter((a) => d(a) < 290 ** 2 || a.f.toString().includes('afueras')); this.pendientes = plan.filter((a) => !cerca.includes(a));
    for (let i = 0; i < cerca.length; i++) { cerca[i].f(); avance((i + 1) / cerca.length); await ceder(); }
    this.palomas = new Palomas(this.escena, this.mat.liso, [[-38.5, 12], [-38.5, 60], [-88, 38], [40, -8], [120, 112], [-30, 672], [120, 600]]); this.listo = true;
  }
  /** Construye lo que falta, más rápido si el jugador se acerca. */
  _continuar(foco) {
    if (!this.pendientes?.length) return; this.turno = (this.turno ?? 0) + 1; let k = 0, m = 1e12; this.pendientes.forEach((a, i) => { const q = (a.x - foco.x) ** 2 + (a.z - foco.z) ** 2; if (q < m) { m = q; k = i; } });
    if (m > 260 ** 2 && this.turno % 6) return; const [a] = this.pendientes.splice(k, 1); a.f(); if (!this.pendientes.length) this.alCompletar?.();
  }

  _obra() { return new Obra(this.col, this.inst, this.marcas); }
  _guardar(o, x, z, extra = 0, plano = false) {
    const s = { x, z, viva: true, base: o.b.mallas(this.mat, { sombra: !plano }), detalle: o.d.mallas(this.mat), extra };
    s.detalle.traverse((m) => { if (m.isMesh && (m.name === 'papel' || m.name === 'pintura')) m.castShadow = false; });
    this.escena.add(s.base, s.detalle); this.sectores.push(s);
  }
  _suelto(f, x, z, extra = 0, plano = false) { const o = this._obra(); f(o); this._guardar(o, x, z, extra, plano); }

  _manzana(m) {
    const o = this._obra(), c = o.b, i = m.id, villa = i >= 100, k = i - 100;
    const piso = villa ? PISO[PISOS_VILLA[k]] ?? PASTO : { 9: ADOQUIN, 8: ADOQUIN, 10: CEMENTO, 11: CEMENTO, 14: CEMENTO, 15: CEMENTO }[i] ?? TIERRA; m.firme = piso === CEMENTO || piso === ADOQUIN;
    Calles.construirCalle(c, m); Calles.construirManzana(c, m, piso);
    if (villa) (VILLA[k] ?? residencial)(o, m); else this[`_m${i}`] ? this[`_m${i}`](o, m) : this._colonia(o, m);
    if (piso === TIERRA || (villa && !VILLA[k])) this._patio(m);
    this._guardar(o, (m.x0 + m.x1) / 2, (m.z0 + m.z1) / 2);
  }

  /** Manzana de casas por los cuatro costados. */
  _colonia(o, m, op = {}) {
    const cerro = m.fila < 2, pisos = (r) => (cerro ? r.de([1, 1, 2, 2, 2, 3]) : r.de([1, 1, 1, 2, 2]));
    const crear = (ob, d) => casa(ob, { ...d, pisos: pisos(d.r) });
    const mixto = (ob, d) => (d.r.prob(op.tiendas ?? 0.18) ? comercio(ob, { ...d, pisos: d.r.de([1, 1, 2]), letra: d.r.de([0, 1, 2, 4, 6, 7, 12, 17, 18, 19]) }) : crear(ob, d));
    const lado = (l, s, x = {}) => { if (!(op.sin ?? '').includes(l)) lotificar(o, m, l, { semilla: s, crear: mixto, hueco: op.hueco, retiro: cerro ? 0.4 : 0.8, ...x }); };
    lado('s', 1); lado('n', 2); const L = m.z1 - m.z0 - 5.2;
    for (const [l, s] of [['e', 3], ['o', 4]]) lado(l, s, { desde: 17.5, hasta: L - 17.5, ancho: [7, 9.5], fondo: [10, 14], hueco: null, crear: (ob, d) => crear(ob, { ...d, estrecha: true }) });
  }
  /** Árboles y matas en los patios. */
  _patio(m) {
    const r = azar(700 + m.id), cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2;
    for (let i = 0; i < 7; i++) { const x = cx + r.entre(-13, 13), z = cz + r.entre(-10, 10); if (Math.abs(x + 38) < 6 && m.id === 1) continue; const t = r.de(['mezquite', 'naranjo', 'buganvilia', 'nopal', 'matorral', 'palma']), y = suelo(x, z) - 0.05; this.inst.poner(t, x, y, z, r() * TAU, r.entre(0.8, 1.15)); if (t === 'mezquite' || t === 'naranjo' || t === 'palma') this.col.cilindro(x, z, 0.2, y, y + 2.5); }
  }

  _m1(o, m) { this._colonia(o, m, { hueco: [m.x1 - m.x0 > 0 ? -43 - m.x0 - 2.6 : 0, -33 - m.x0 - 2.6] }); Lugares.escalinata(o, -39.7, -36.3, -79.6, -145.6); }
  _m5(o, m) { this._colonia(o, m, { tiendas: 0.4 }); }
  _m6(o, m) { this._colonia(o, m, { tiendas: 0.4 }); }
  _m8(o, m) { Lugares.templo(o, m); }
  _m9(o, m) { Lugares.plaza(o, m); }
  _m10(o, m) {
    const cz = (m.z0 + m.z1) / 2; o.marco(m.x0 + 2.6, ALTO_BANQUETA, cz, 3); portales(o, { L: m.z1 - m.z0 - 5.2, fondo: 20, r: azar(71) });
    o.marco(m.x1 - 2.6 - 9, ALTO_BANQUETA, m.z0 + 2.6, 2); hotel(o, { w: 18, d: 14, r: azar(72) });
    const tienda = (ob, d) => comercio(ob, { ...d, pisos: d.r.de([1, 2, 2]), letra: [15, 17, 12, 19, 4, 5, 7, 0][d.i % 8] });
    lotificar(o, m, 'e', { desde: 17, semilla: 5, ancho: [8, 11], fondo: [11, 14], crear: tienda });
    lotificar(o, m, 'n', { desde: 21.5, hasta: 40, semilla: 6, ancho: [8, 10], fondo: [10, 12], crear: tienda });
    lotificar(o, m, 's', { desde: 21.5, hasta: 44, semilla: 7, ancho: [9, 12], fondo: [10, 13], crear: tienda });
  }
  _m11(o, m) {
    lotificar(o, m, 'n', { semilla: 8, fondo: [11, 14], ancho: [8, 11], crear: (ob, d) => comercio(ob, { ...d, pisos: d.r.de([1, 1, 2]), letra: [10, 2, 6, 19, 1, 12, 17][d.i % 7] }) });
    Lugares.tianguis(o, m); o.marco(m.x0 + 20, ALTO_BANQUETA, m.z1 - 1.6, 0); Lugares.bardaPintada(o, 'baile', 14, 2.6, 0xe8dfce);
  }
  _m13(o, m) {
    lotificar(o, m, 'n', { semilla: 9, fondo: [12, 15], ancho: [8, 11], crear: (ob, d) => comercio(ob, { ...d, pisos: d.r.de([1, 2, 2]), letra: [27, 16, 5, 18, 4, 7, 10][d.i % 7] }) });
    this._colonia(o, m, { sin: 'n' });
  }
  _m14(o, m) {
    Lugares.gasolinera(o, m.x0 + 15, m.z0 + 20, 3); lotificar(o, m, 's', { semilla: 10, crear: (ob, d) => (d.i % 3 === 1 ? comercio(ob, { ...d, letra: 10 }) : casa(ob, { ...d, pisos: d.r.de([1, 2]) })) });
    lotificar(o, m, 'e', { semilla: 11, hasta: 42, fondo: [12, 16], ancho: [8, 11], crear: (ob, d) => casa(ob, { ...d, pisos: d.r.de([1, 1, 2]) }) });
    o.marco(m.x0 + 3, ALTO_BANQUETA, m.z0 + 41.5, 3); Lugares.bardaPintada(o, 'barda2', 9, 2.4, 0xe8dfce);
    for (const [x, z] of [[24, 44], [32, 40], [29, 48]]) { this.inst.poner('mesa', m.x0 + x - 14, ALTO_BANQUETA, m.z0 + z, x); }
  }
  _m15(o, m) { Lugares.tallerYCancha(o, m); garaje(o, m.x0 + 2.6, m.z0 + 46, 3); lotificar(o, m, 'e', { semilla: 12, hasta: 20, fondo: [10, 12], ancho: [8, 10], crear: (ob, d) => casa(ob, { ...d, pisos: 1 }) }); }

  /** Luces de la ciudad según la hora, y asfalto mojado según el clima. */
  aplicarLuz(mojado) {
    const n = this.cielo.noche, m = this.mat; uNoche.value = n; m.charco.opacity = n; m.foco.opacity = n; m.charco.visible = m.foco.visible = n > 0.03; for (const k of ['letreros', 'letreros2']) m[k].emissiveIntensity = 0.12 + n * 0.55;
    m.asfalto.reflectivity = config.reflejos ? mojado * 0.12 * (1 - n * 0.7) : 0; m.asfalto.color.setScalar(1 - mojado * 0.45); m.banqueta.color.setScalar(1 - mojado * 0.22); m.tierra.color.setScalar(1 - mojado * 0.25);
  }

  /** Cada cuadro: distancia de dibujado, nivel de detalle, cielo, viento y palomas. */
  actualizar(foco, camara, dt, t) {
    const p = camara.position, D = config.distancia, d2 = 62 * config.detalle;
    for (const s of this.sectores) {
      const dx = Math.max(0, Math.abs(p.x - s.x) - 40), dz = Math.max(0, Math.abs(p.z - s.z) - 40), q = Math.hypot(dx, dz); s.base.visible = q < D + s.extra; s.detalle.visible = q < d2 + (s.extra > 1000 ? D : 0);
      // Memoria: lo que quedó muy lejos se descarga de la tarjeta gráfica y vuelve a subir solo al acercarse.
      if (q > D + s.extra + 120 && s.viva) { s.viva = false; for (const g of [s.base, s.detalle]) for (const m of g.children) m.geometry.dispose(); } else if (s.base.visible) s.viva = true;
    }
    if (this.cables) this.cables.visible = p.z < 150 + D; this._continuar(foco);
    this.inst.actualizar(p, config.detalle, D); this.cielo.actualizar(foco, camara, t); uViento.value = t; this.palomas?.actualizar(foco, dt, t);
  }
}
void THREE; void Constructor;
