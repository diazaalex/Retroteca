/** Información en pantalla: mapa, lugar, vida, dinero, reloj, misión, velocímetro y avisos. */
import { Minimapa } from './minimapa.js';
import { LUGARES, nombreZona } from '../world/trazo.js';
import { config } from '../config.js';
import { cobrar, partida, pesos } from '../partida.js';

const CLAVE = 'rumbo-sonora/lugares-v1', $ = (s) => document.querySelector(s), txt = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export class Hud {
  constructor() { this.mapa = new Minimapa($('#minimapa')); this.leer(); this.zona = ''; this.n = 0; this.visto = null; this.cola = []; this.contar(); }
  leer() { this.vistos = new Set(); try { for (const id of JSON.parse(localStorage.getItem(CLAVE)) ?? []) if (LUGARES.some((l) => l.id === id)) this.vistos.add(id); } catch { /* sin guardado */ } this.contar(); }
  contar() { txt($('#contador'), `Lugares ${this.vistos.size} de ${LUGARES.length}`); }
  actualizar(jug, yaw, fps, reloj, dt) {
    if (this.n++ % 2 === 0) this.mapa.actualizar(jug, yaw, this.vistos);
    if (this.n % 12 === 0) {
      const z = nombreZona(jug.pos.x, jug.pos.z); if (z.nombre !== this.zona) { this.zona = z.nombre; txt($('#zona'), z.nombre); }
      if (z.id && LUGARES.includes(z) && !this.vistos.has(z.id)) { this.vistos.add(z.id); this.contar(); try { localStorage.setItem(CLAVE, JSON.stringify([...this.vistos])); } catch { /* sin guardado */ } cobrar(25); this.aviso(z.nombre, this.vistos.size === LUGARES.length ? 'Ya conoces todo el mapa' : 'Lugar descubierto: +$25'); }
      const v = $('#vida'); v.firstElementChild.style.transform = `scaleX(${partida.vida / 100})`; v.classList.toggle('baja', partida.vida < 30); v.setAttribute('aria-valuenow', Math.round(partida.vida)); txt($('#reloj'), reloj); if (this.visto !== partida.dinero) { const d = $('#dinero'); txt(d, pesos(partida.dinero)); if (this.visto !== null && partida.dinero > this.visto) { d.classList.remove('sube'); void d.offsetWidth; d.classList.add('sube'); } this.visto = partida.dinero; }
    }
    if (this.n % 20 === 0) { const f = $('#fps'); f.hidden = !config.verFps; if (config.verFps) txt(f, `${Math.round(fps)} FPS`); }
    const a = jug.vehiculo, t = $('#tablero'); if (t.hidden === !!a) { t.hidden = !a; document.body.classList.toggle('manejando', !!a); if (a) txt($('#auto'), a.esp.nombre); } if (a && this.n % 4 === 0) { txt($('#auto'), a.esp.nombre); txt(t.querySelector('b'), String(Math.round(a.kmh))); const g = $('#gasolina'), q = a.combustible / a.esp.tanque; g.firstElementChild.style.transform = `scaleX(${q})`; g.classList.toggle('baja', q < 0.15); g.setAttribute('aria-valuenow', Math.round(q * 100)); }
    this.espera = (this.espera ?? 0) - dt; if (this.cola.length && this.espera <= 0) this._mostrar(...this.cola.shift());
  }
  mision(nombre, texto = '', t = null, urge = false, extra = '') { const m = $('#mision'); m.hidden = !nombre; if (!nombre) return; txt(m.children[0], nombre); txt(m.children[1], extra ? `${texto} · ${extra}` : texto); txt(m.children[2], t === null ? '' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`); m.classList.toggle('urge', urge); }
  accion(texto) { if (texto === this.acc) return; this.acc = texto; const p = $('#accion'), b = $('#t-accion'); p.hidden = b.hidden = !texto; if (texto) { txt(p.lastElementChild, texto); txt(b, texto.length > 24 ? texto.split(' ')[0] : texto); } }
  /** Avisos en fila: ninguno tapa al anterior antes de tiempo. */
  aviso(titulo, sub) { if (this.cola.length > 3) this.cola.shift(); if ((this.espera ?? 0) > 0) { this.cola.push([titulo, sub]); this.espera = Math.min(this.espera, 0.7); } else this._mostrar(titulo, sub); }
  _mostrar(titulo, sub) { const a = $('#aviso'); a.querySelector('b').textContent = titulo; a.querySelector('span').textContent = sub; a.classList.remove('ver'); void a.offsetWidth; a.classList.add('ver'); this.espera = 1.6; }
  destello() { const h = $('#hud'); h.animate?.([{ backgroundColor: 'rgba(255,255,255,.95)' }, { backgroundColor: 'rgba(255,255,255,0)' }], { duration: 420 }); }
}
