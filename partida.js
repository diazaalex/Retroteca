/** Progreso del jugador y guardado automático en este navegador. */
const CLAVE = 'rumbo-sonora/partida-v1';
const NUEVA = () => ({ v: 1, dinero: 600, vida: 100, hora: 8.5, clima: 'despejado', autos: [{ id: 1, tipo: 'compacto', color: 0xd85f22, rin: 0xc9ccd0, polarizado: 0, motor: 0, combustible: 30, dano: 0, garaje: 'A' }], garajes: { A: true, B: false }, ropa: { camisa: 0x1f6f78, gorra: 0xb5342a }, records: {}, hechas: {}, tunas: [], ultimo: 1, pos: null, ganado: 0 });

export const partida = NUEVA();
const oyentes = new Set(); let sucio = false;
export const alCambiarPartida = (f) => oyentes.add(f);
const avisar = (q) => { sucio = true; for (const f of oyentes) f(q); };

export function cargarPartida() { try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && g.v === 1 && Array.isArray(g.autos)) { Object.assign(partida, NUEVA(), g); return true; } } catch { /* partida nueva */ } return false; }
export function guardarPartida(forzar = false) { if (!sucio && !forzar) return; sucio = false; try { localStorage.setItem(CLAVE, JSON.stringify(partida)); } catch { /* sin almacenamiento: se juega igual */ } }
export function borrarPartida() { Object.assign(partida, NUEVA()); try { localStorage.removeItem(CLAVE); localStorage.removeItem('rumbo-sonora/lugares-v1'); } catch { /* nada que borrar */ } avisar('todo'); }
export function cobrar(n) { partida.dinero += Math.round(n); partida.ganado += Math.round(n); avisar('dinero'); }
export function pagar(n) { if (partida.dinero < n) return false; partida.dinero -= Math.round(n); avisar('dinero'); return true; }
/** Quita dinero hasta donde alcance (multas y gastos médicos). */
export function multa(n) { const q = Math.min(partida.dinero, Math.round(n)); partida.dinero -= q; avisar('dinero'); return q; }
export function cambio(q = 'todo') { avisar(q); }
export const pesos = (n) => '$' + Math.round(n).toLocaleString('es-MX');
