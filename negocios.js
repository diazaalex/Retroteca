/** Negocios donde se gasta el dinero: comida, ropa, gasolina, taller, agencia de autos y garajes. */
import { COLORES, RINES, TIPOS } from '../vehicles/especificaciones.js';
import { cambio, cobrar, pagar, partida, pesos } from '../partida.js';
import { suelo } from '../world/trazo.js';

const N = (id, tipo, nombre, letra, color, x, z, r, op = {}) => ({ id, tipo, nombre, letra, color, x, z, r, ...op });
export const NEGOCIOS = [
  N('dogos', 'comida', 'Dogos estilo Sonora', '$', '#ff9a5a', -19, 63.6, 2.6), N('abarrotes', 'comida', 'Abarrotes La Esquina', '$', '#ff9a5a', 12.2, 64.9, 2.6), N('super', 'comida', 'Súper La Canasta', '$', '#ff9a5a', 19.5, 590, 3),
  N('zapateria', 'ropa', 'Zapatería El Tacón', '$', '#ff9ac4', 12.2, 35, 2.6), N('boutique', 'ropa', 'Boutique Estilo', '$', '#ff9ac4', 31, 590, 3),
  N('gasA', 'gas', 'Gas del Desierto', 'B', '#c9a0ff', 22, 99.5, 9.5, { auto: true }), N('gasB', 'gas', 'Gas del Desierto', 'B', '#c9a0ff', -24, 507, 9.5, { auto: true }),
  N('tallerA', 'taller', 'Taller El Chaparro', 'T', '#8fb8ff', 94.5, 99.5, 5.5, { auto: true }), N('tallerB', 'taller', 'Servicio Autos El Valle', 'T', '#8fb8ff', 30, 550, 5, { auto: true }),
  N('agencia', 'agencia', 'Autos El Valle', 'A', '#ffe23a', 33.2, 521, 5), N('garajeA', 'garaje', 'Garaje de Nopalera', 'G', '#ffc04a', 79.4, 125.5, 4.6, { ciudad: 'A', salida: [77.4, 125.5, Math.PI] }), N('garajeB', 'garaje', 'Garaje de Villa Pitahaya', 'G', '#ffc04a', 88.6, 682, 4.6, { ciudad: 'B', salida: [87.3, 682, Math.PI], precio: 6500 }),
];
const COMIDA = [['Refresco y papitas', 25, 20], ['Dogo con todo', 45, 50], ['Orden de carne asada', 90, 100]], CAMISAS = [0x1f6f78, 0xb5342a, 0x2f5fa8, 0xe0a321, 0xd9508b, 0x3f7a3a, 0x2b2d33, 0xf2ede2], GORRAS = [0xb5342a, 0x1f4f9c, 0x2b2d33, 0xe0a321, 0x3f7a3a, 0xf2ede2];

export class Negocios {
  constructor({ jugador, flota, menu, hud, sonido, camaras, col, vestir }) { Object.assign(this, { j: jugador, f: flota, menu, hud, s: sonido, cam: camaras, col, vestir }); this.abierta = null; this.expo = []; }
  /** Patio de exhibición de la agencia. */
  exhibir() { Object.keys(TIPOS).forEach((t, i) => { const v = this.f.crear(t, 21, 494 + i * 9.4, -Math.PI / 2 - 0.35, COLORES[(i * 3 + 7) % COLORES.length], { bloqueado: true, venta: true }); this.expo.push(v); }); }
  cerca() { const p = this.j.pos, v = this.j.vehiculo; return NEGOCIOS.find((n) => Math.hypot(n.x - p.x, n.z - p.z) < n.r + (v && n.tipo !== 'gas' ? 1.5 : 0) && (n.auto ? !!v : n.tipo === 'agencia' || n.tipo === 'garaje' || !v) && Math.abs(p.y - suelo(n.x, n.z)) < 2) ?? null; }
  verbo(n) { return { comida: 'Comprar en ', ropa: 'Entrar a ', gas: 'Cargar gasolina en ', taller: 'Entrar a ', agencia: 'Ver autos en ', garaje: 'Abrir ' }[n.tipo] + n.nombre; }
  fichas() { return NEGOCIOS.map((n) => ({ x: n.x, z: n.z, letra: n.letra, color: n.color })); }

  abrir(n) { this.abierta = n; this[n.tipo](n); }
  cerrar() { this.abierta = null; this.foco = null; }
  _pinta(n, nota, items) { this.menu.tienda(n.nombre, nota, items); }
  _compra(n, precio, f) { if (!pagar(precio)) { this.hud.aviso('No te alcanza', `Te faltan ${pesos(precio - partida.dinero)}`); this.s.falla(); return; } f(); this.s.moneda(); cambio('compra'); this[n.tipo](n); }

  comida(n) { this._pinta(n, `Tu vida está al ${Math.round(partida.vida)} %.`, COMIDA.map(([t, p, v]) => ({ t, n: `Recupera ${v} % de vida`, p, off: partida.vida >= 100 && 'Satisfecho', f: () => this._compra(n, p, () => { partida.vida = Math.min(100, partida.vida + v); }) }))); }
  ropa(n) { const m = (campo, t, lista) => ({ t, n: '$120 cada cambio', muestras: lista, elegido: partida.ropa[campo], f: (c) => this._compra(n, 120, () => { partida.ropa[campo] = c; this.vestir(); }) }); this.foco = { x: this.j.pos.x, y: this.j.pos.y + 1.1, z: this.j.pos.z, d: 3.2, persona: true }; this._pinta(n, 'Escoge color y te lo llevas puesto.', [m('camisa', 'Camisa a cuadros', CAMISAS), m('gorra', 'Gorra', GORRAS)]); }
  gas(n) { const v = this.j.vehiculo, falta = v.esp.tanque - v.combustible, l = Math.round(falta * 24), diez = Math.min(falta, 100 / 24); this.foco = this._deVehiculo(v); this._pinta(n, `Tanque: ${Math.round(v.combustible)} de ${v.esp.tanque} litros. El litro cuesta $24.`, [{ t: 'Llenar el tanque', n: `${falta.toFixed(1)} litros`, p: l, off: falta < 0.5 && 'Lleno', f: () => this._compra(n, l, () => { v.combustible = v.esp.tanque; }) }, { t: 'Echarle $100', n: `${diez.toFixed(1)} litros`, p: 100, off: falta < 4.2 && 'No cabe', f: () => this._compra(n, 100, () => { v.combustible = Math.min(v.esp.tanque, v.combustible + 100 / 24); }) }]); }
  _deVehiculo(v) { return { x: v.pos.x, y: v.pos.y + 0.8, z: v.pos.z, d: v.esp.L * 1.45 + 1.2 }; }
  taller(n) {
    const v = this.j.vehiculo; this.foco = this._deVehiculo(v); const pon = (p, f) => this._compra(n, p, f), arreglo = Math.round(v.dano * 7), costo = [900, 1900, 3600][v.motor];
    this._pinta(n, v.propio ? `${v.esp.nombre}, tu ${v.esp.clase.toLowerCase()}.` : 'Este vehículo no es tuyo: lo que le pongas se pierde si lo dejas.', [{ t: 'Reparar golpes', n: v.dano < 1 ? 'Está entero' : `Daño ${Math.round(v.dano)} %`, p: arreglo, off: v.dano < 1 && 'Sin daño', f: () => pon(arreglo, () => { v.dano = 0; }) }, { t: 'Pintura', n: '$250 cada color', muestras: COLORES, elegido: v.color, f: (c) => pon(250, () => { v.color = c; }) }, { t: 'Rines', n: '$400 cada color', muestras: RINES, elegido: v.rin, f: (c) => pon(400, () => { v.rin = c; }) }, { t: 'Motor', n: v.motor >= 3 ? 'Afinación máxima' : `Nivel ${v.motor + 1} de 3: más aceleración y velocidad`, p: costo, off: v.motor >= 3 && 'Al máximo', f: () => pon(costo, () => { v.motor++; }) }, ...(v.esp.dos ? [] : [{ t: 'Vidrios polarizados', n: 'Cristales oscuros', p: 600, off: v.polarizado && 'Puestos', f: () => pon(600, () => { v.polarizado = 1; }) }])]);
  }
  agencia(n) {
    const v = this.sel ?? this.expo[0]; this.sel = v; this.foco = this._deVehiculo(v); const cupo = (partida.garajes.A ? 4 : 0) + (partida.garajes.B ? 4 : 0), lleno = partida.autos.length >= cupo;
    this._pinta(n, `Tienes ${partida.autos.length} de ${cupo} lugares en tus garajes. Toca un vehículo para verlo.`, this.expo.map((e) => ({ t: e.esp.nombre, n: `${e.esp.clase} · ${Math.round(e.esp.vmax * 3.6)} km/h · tanque de ${e.esp.tanque} L`, p: e.esp.precio, off: lleno && 'Sin lugar', ver: () => { this.sel = e; this.foco = this._deVehiculo(e); }, f: () => { this.sel = e; this._compra(n, e.esp.precio, () => { const id = Math.max(0, ...partida.autos.map((a) => a.id)) + 1; partida.autos.push({ id, tipo: e.tipo, color: e.color, rin: 0xc9ccd0, polarizado: 0, motor: 0, combustible: e.esp.tanque, dano: 0, garaje: partida.garajes.B ? 'B' : 'A' }); this.entregar(id, [6.6, 521, Math.PI]); this.hud.aviso(e.esp.nombre, 'Es tuyo. Te espera sobre el bulevar'); }); } })));
  }
  garaje(n) {
    if (!partida.garajes[n.ciudad]) { this._pinta(n, 'Guarda hasta cuatro vehículos más y sácalos en cualquiera de tus garajes.', [{ t: 'Comprar este garaje', n: 'Cuatro lugares', p: n.precio, f: () => this._compra(n, n.precio, () => { partida.garajes[n.ciudad] = true; }) }]); return; }
    const mio = this.f.v.find((v) => v.propio); this._pinta(n, 'Tus vehículos se guardan con su gasolina, golpes y mejoras.', partida.autos.map((a) => { const T = TIPOS[a.tipo], fuera = mio?.propio === a.id; return { t: T.nombre, n: `${T.clase} · gasolina ${Math.round((a.combustible / T.tanque) * 100)} % · daño ${Math.round(a.dano)} %`, boton: fuera ? 'Traer' : 'Sacar', f: () => { this.guardarEstado(); if (this.j.vehiculo) this.j.bajar(); this.entregar(a.id, n.salida); this.s.puerta(); this.hud.aviso(T.nombre, 'Listo afuera del garaje'); this.menu.salirTienda(); } }; }).concat(partida.autos.length > 1 ? [{ t: 'Vender el último que sacaste', n: 'Pagan la mitad', boton: 'Vender', f: () => { const i = partida.autos.findIndex((a) => a.id === partida.ultimo); if (i < 0) return; const [a] = partida.autos.splice(i, 1); const v = this.f.v.find((q) => q.propio === a.id); if (v) { if (this.j.vehiculo === v) this.j.bajar(); this.f.quitar(v); } partida.ultimo = partida.autos[0].id; cobrar(TIPOS[a.tipo].precio / 2); this.s.moneda(); this.garaje(n); } }] : []));
  }

  /** Copia el estado del vehículo propio que anda en la calle a la partida. */
  guardarEstado() { for (const v of this.f.v) if (v.propio) { const a = partida.autos.find((q) => q.id === v.propio); if (a) Object.assign(a, { color: v.color, rin: v.rin, polarizado: v.polarizado, motor: v.motor, combustible: +v.combustible.toFixed(1), dano: Math.round(v.dano) }); } }
  /** Pone en la calle un vehículo propio; el anterior regresa solo al garaje. */
  entregar(id, [x, z, g]) { this.guardarEstado(); const v0 = this.f.v.find((v) => v.propio); if (v0) { if (this.j.vehiculo === v0) this.j.vehiculo = null; this.f.quitar(v0); } const a = partida.autos.find((q) => q.id === id) ?? partida.autos[0]; for (const o of [...this.f.v]) if (!o.bloqueado && o !== this.j.vehiculo && Math.hypot(o.pos.x - x, o.pos.z - z) < 5) this.f.quitar(o); const v = this.f.crear(a.tipo, x, z, g, a.color, { propio: a.id, rin: a.rin, polarizado: a.polarizado, motor: a.motor, combustible: a.combustible, dano: a.dano }); partida.ultimo = a.id; cambio('auto'); return v; }
}
