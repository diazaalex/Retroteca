/** Título, pausa, configuración y controles. Todas las opciones se aplican al momento. */
import { config, ponerOpcion } from '../config.js';
import { partida, pesos } from '../partida.js';

const $ = (s) => document.querySelector(s);
const OPCIONES = [
  ['camara', 'Cámara', 'lista', [['tercera', 'Tercera persona'], ['primera', 'Primera persona']]],
  ['volumen', 'Volumen', 'rango', [0, 1, 0.05, (v) => `${Math.round(v * 100)} %`]],
  ['musica', 'Radio en el auto', 'si', null],
  ['calidad', 'Calidad', 'lista', [['auto', 'Automática'], ['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']]],
  ['sombras', 'Sombras', 'lista', [['apagadas', 'No'], ['bajas', 'Bajas'], ['medias', 'Medias'], ['altas', 'Altas']]],
  ['distancia', 'Distancia de dibujado', 'rango', [120, 460, 10, (v) => `${v} m`]],
  ['detalle', 'Detalle a lo lejos', 'rango', [0.4, 2, 0.1, (v) => `${Math.round(v * 100)} %`]],
  ['resolucion', 'Resolución', 'rango', [0.5, 2, 0.05, (v) => `${Math.round(v * 100)} %`]],
  ['resolucionAuto', 'Bajar resolución si va lento', 'si', null],
  ['reflejos', 'Reflejos en asfalto mojado', 'si', null],
  ['trafico', 'Autos en la calle', 'rango', [0, 1.5, 0.1, (v) => (v ? `${Math.round(v * 100)} %` : 'Ninguno')]],
  ['peatones', 'Peatones', 'rango', [0, 1.5, 0.1, (v) => (v ? `${Math.round(v * 100)} %` : 'Ninguno')]],
  ['limiteFps', 'Límite de FPS', 'lista', [[30, '30'], [60, '60'], [0, 'Libre']]],
  ['verFps', 'Mostrar FPS', 'si', null],
  ['sensibilidad', 'Sensibilidad de cámara', 'rango', [0.3, 2.5, 0.1, (v) => v.toFixed(1)]],
  ['invertirY', 'Invertir eje vertical', 'si', null],
  ['camaraAsistida', 'Cámara se acomoda sola', 'si', null],
];

export class Menu {
  constructor({ jugar, reaparecer, borrar, salirTienda, abrirMapa }) {
    this.salirTienda = salirTienda; this.abrirMapa = abrirMapa; this.panel = $('#menu'); this.visible = true; this._opciones();
    $('#b-jugar').addEventListener('click', jugar); $('#b-plaza').addEventListener('click', () => { reaparecer(); jugar(); });
    for (const b of document.querySelectorAll('[data-ir]')) b.addEventListener('click', () => this.ir(b.dataset.ir));
    $('#t-salir').addEventListener('click', salirTienda); const bo = $('#b-borrar'); let seguro = false; bo.addEventListener('click', () => { if (!seguro) { seguro = true; bo.textContent = '¿Seguro? Toca otra vez para borrar todo'; setTimeout(() => { seguro = false; bo.textContent = 'Borrar partida y empezar de cero'; }, 4000); } else borrar(); });
    const p = $('#b-completa'); if (document.fullscreenEnabled) { p.hidden = false; p.addEventListener('click', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { p.hidden = true; } }); document.addEventListener('fullscreenchange', () => { p.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'; }); }
  }
  avance(v) { $('#carga i').style.transform = `scaleX(${v})`; }
  listo() { $('#carga').hidden = true; const b = $('#b-jugar'); b.disabled = false; b.textContent = 'Jugar'; if (matchMedia('(hover: hover)').matches) b.focus({ preventScroll: true }); }
  abrir(seccion = 'inicio') { this.visible = true; this.panel.hidden = false; document.body.classList.add('en-menu'); this.ir(seccion); $('#b-mapa').hidden = false; $('#resumen').textContent = `${pesos(partida.dinero)} en la bolsa · ${Object.values(partida.hechas).reduce((a, b) => a + b, 0)} trabajos cumplidos · ${partida.tunas.length} de 16 tunas doradas`; $('#b-jugar').textContent = 'Continuar'; $('#b-plaza').hidden = false; $('#estado').textContent = 'Juego en pausa'; if (seccion === 'inicio') $('#b-jugar').focus({ preventScroll: true }); }
  cerrar() { this.visible = false; this.panel.hidden = true; document.body.classList.remove('en-menu'); }
  ir(id) { for (const s of document.querySelectorAll('#menu section')) s.hidden = s.id !== 'm-' + id; if (id === 'config') this.pintar(); if (id === 'mapa') this.abrirMapa(); this.panel.scrollTop = 0; }
  _opciones() {
    const caja = $('#opciones');
    for (const [k, nombre, tipo, d] of OPCIONES) {
      const f = document.createElement('div'); f.className = 'fila ' + tipo; const t = document.createElement('label'); t.textContent = nombre; f.append(t);
      if (tipo === 'lista') { const g = document.createElement('div'); g.className = 'grupo'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', nombre); for (const [v, n] of d) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.k = k; b.dataset.v = v; b.addEventListener('click', () => { ponerOpcion(k, v); this.pintar(); }); g.append(b); } f.append(g); }
      else if (tipo === 'rango') { const i = document.createElement('input'), o = document.createElement('output'); i.type = 'range'; i.id = 'o-' + k; [i.min, i.max, i.step] = d; t.htmlFor = i.id; i.addEventListener('input', () => { o.textContent = d[3](+i.value); ponerOpcion(k, +i.value); this.pintar(i); }); f.append(o, i); }
      else { const b = document.createElement('button'); b.type = 'button'; b.className = 'switch'; b.id = 'o-' + k; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', nombre); b.addEventListener('click', () => { ponerOpcion(k, !config[k]); this.pintar(); }); f.append(b); }
      caja.append(f);
    }
  }
  pintar(menos = null) {
    for (const [k, , tipo, d] of OPCIONES) {
      if (tipo === 'lista') for (const b of document.querySelectorAll(`[data-k="${k}"]`)) b.setAttribute('aria-pressed', String(config[k]) === b.dataset.v);
      else if (tipo === 'rango') { const i = $('#o-' + k); if (i !== menos) i.value = config[k]; i.previousElementSibling.textContent = d[3](config[k]); }
      else $('#o-' + k).setAttribute('aria-checked', config[k]);
    }
  }

  /** Lista de compras de un negocio. items: { t, n, p, off, f, ver, muestras, elegido, boton } */
  tienda(nombre, nota, items) {
    if (!this.visible || $('#m-tienda').hidden) { this.visible = true; this.panel.hidden = false; document.body.classList.add('en-menu'); this.ir('tienda'); } $('#t-nombre').textContent = nombre; $('#t-nota').textContent = nota; $('#t-dinero').textContent = pesos(partida.dinero); const L = $('#t-lista'); L.replaceChildren();
    for (const i of items) {
      const d = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p'); d.className = 'articulo'; b.textContent = i.t; p.textContent = i.n; d.append(b, p); L.append(d);
      if (i.muestras) { d.style.borderBottom = '0'; const m = document.createElement('div'); m.className = 'muestras'; for (const c of i.muestras) { const q = document.createElement('button'); q.type = 'button'; q.style.background = '#' + c.toString(16).padStart(6, '0'); q.setAttribute('aria-label', `${i.t}, color ${i.muestras.indexOf(c) + 1}`); q.setAttribute('aria-pressed', c === i.elegido); q.addEventListener('click', () => { if (c !== i.elegido) i.f(c); }); m.append(q); } L.append(m); continue; }
      const q = document.createElement('button'); q.type = 'button'; q.textContent = i.off || i.boton || pesos(i.p); q.disabled = !!i.off; q.addEventListener('click', (e) => { e.stopPropagation(); i.f(); }); d.append(q); if (i.ver) { d.style.cursor = 'pointer'; d.addEventListener('click', i.ver); }
    }
  }
}
