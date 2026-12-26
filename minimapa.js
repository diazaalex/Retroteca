/** Minimapa: la ciudad se dibuja una vez en un lienzo aparte y luego solo se gira y recorta. */
import { CIUDADES, LIMITES, LUGARES, MANZANAS, RADIO_ESQUINA, VIAS, cauce } from '../world/trazo.js';

const ESC = 2, X0 = LIMITES.x0 - 24, Z0 = LIMITES.z0 - 24, W = LIMITES.x1 - LIMITES.x0 + 48, H = LIMITES.z1 - LIMITES.z0 + 48, VISTA = 78;
const TINTA = { casa: '#d98a5b', comercio: '#c25a55', portal: '#b5462f', templo: '#fff7e6', kiosko: '#c4452f', jardin: '#7fa24c', mercado: '#e3a63a', cancha: '#4f8f78', mirador: '#dcb283', silos: '#c9ced2', agua: '#3fa3ad', 'campo-trigo': '#e0bd62', 'campo-maiz': '#7f9a42', 'campo-cartamo': '#e59a3a', 'campo-garbanzo': '#84b058', 'campo-chile': '#a86a3a' };

export class Minimapa {
  constructor(lienzo) { this.c = lienzo; this.g = lienzo.getContext('2d'); this.mapa = document.createElement('canvas'); this.mapa.width = W * ESC; this.mapa.height = H * ESC; this.ruta = null; this.marcas = []; }
  /** Dibuja todo el mundo una sola vez; se repite cuando termina la carga de fondo. */
  dibujarCiudad(huellas) {
    const g = this.mapa.getContext('2d'); g.setTransform(ESC, 0, 0, ESC, -X0 * ESC, -Z0 * ESC); const q = g.createLinearGradient(0, Z0, 0, Z0 + H); q.addColorStop(0, '#a8683f'); q.addColorStop(0.08, '#b87a4a'); q.addColorStop(0.12, '#d7a86c'); q.addColorStop(0.44, '#d7a86c'); q.addColorStop(0.5, '#bfae70'); q.addColorStop(1, '#c4ac6e'); g.fillStyle = q; g.fillRect(X0, Z0, W, H);
    g.strokeStyle = '#efdcb4'; g.lineWidth = 26; g.beginPath(); for (let x = X0; x <= X0 + W; x += 8) g.lineTo(x, cauce(x)); g.stroke();
    for (const v of VIAS) { g.fillStyle = v.pavimento ? '#3b2c3f' : '#a9764a'; if (v.eje === 'x') g.fillRect(v.c - v.ancho / 2, v.a, v.ancho, v.b - v.a); else g.fillRect(v.a, v.c - v.ancho / 2, v.b - v.a, v.ancho); }
    for (const c of CIUDADES) { g.fillStyle = '#3b2c3f'; for (const k of c.X) g.fillRect(k.x - k.ancho / 2, c.z0 - 4, k.ancho, c.z1 - c.z0 + 8); for (const k of c.Z) g.fillRect(c.x0 - 4, k.z - k.ancho / 2, c.x1 - c.x0 + 8, k.ancho); }
    g.fillStyle = '#f3e2bd'; for (const m of MANZANAS) { g.beginPath(); g.roundRect(m.x0, m.z0, m.x1 - m.x0, m.z1 - m.z0, RADIO_ESQUINA); g.fill(); }
    for (const [x, z, w, h, t] of huellas) { g.fillStyle = TINTA[t] ?? TINTA.casa; g.fillRect(x, z, w, h); } g.fillStyle = '#e9dfcc'; g.fillRect(-39.7, -146, 3.4, 67); g.fillRect(-27.8, -181, 2.6, 26); g.fillStyle = '#6b4030'; g.fillRect(LIMITES.x0 - 3, LIMITES.z0, 3, 440);
  }
  actualizar(jug, yaw, vistos) {
    const c = this.c, g = this.g, d = Math.min(2, devicePixelRatio || 1), n = Math.round(c.clientWidth * d); if (!n) return; if (c.width !== n) c.width = c.height = n;
    const r = n / 2, e = r / VISTA; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.save(); g.beginPath(); g.arc(r, r, r, 0, 7); g.clip(); g.fillStyle = '#d7a86c'; g.fillRect(0, 0, n, n);
    // Arriba siempre es hacia donde mira la cámara
    g.translate(r, r); g.rotate(yaw - Math.PI); g.scale(e / ESC, e / ESC); g.translate(-(jug.pos.x - X0) * ESC, -(jug.pos.z - Z0) * ESC); g.drawImage(this.mapa, 0, 0); if (this.ruta) this._linea(g, 7 * ESC, X0, Z0, ESC); g.restore();
    const cs = Math.cos(yaw - Math.PI), sn = Math.sin(yaw - Math.PI), pt = (x, z) => { const a = (x - jug.pos.x) * e, b = (z - jug.pos.z) * e; return [a * cs - b * sn, a * sn + b * cs]; };
    // Lugares por descubrir: si quedan lejos, se asoman en la orilla (solo los de la zona donde andas)
    for (const l of LUGARES) { if (Math.abs((l.z0 + l.z1) / 2 - jug.pos.z) > 330) continue; let [x, y] = pt((l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2); const k = Math.hypot(x, y), m = r * 0.86, lejos = k > m; if (vistos.has(l.id) && lejos) continue; if (lejos) { x *= m / k; y *= m / k; } g.beginPath(); g.arc(r + x, r + y, (lejos ? 3.2 : 4.6) * d, 0, 7); g.fillStyle = vistos.has(l.id) ? '#fff7e6' : '#e8327c'; g.fill(); g.lineWidth = 1.6 * d; g.strokeStyle = '#1d1220'; g.stroke(); }
    for (const m of this.marcas) { let [x, y] = pt(m.x, m.z); const k = Math.hypot(x, y), q = r * 0.88, lejos = k > q; if (lejos && !m.fija) continue; if (lejos) { x *= q / k; y *= q / k; } icono(g, r + x, r + y, d, m); }
    // Norte y jugador
    const [nx, ny] = [sn * r * 0.87, -cs * r * 0.87]; g.fillStyle = '#1d1220'; g.beginPath(); g.arc(r + nx, r + ny, 9 * d, 0, 7); g.fill(); g.fillStyle = '#ffe23a'; g.font = `700 ${13 * d}px "Barlow Condensed", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', r + nx, r + ny + d * 0.6);
    g.save(); g.translate(r, r); g.rotate(yaw - jug.giro); g.beginPath(); g.moveTo(0, -9 * d); g.lineTo(6.5 * d, 7.5 * d); g.lineTo(0, 3.6 * d); g.lineTo(-6.5 * d, 7.5 * d); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.2 * d; g.lineJoin = 'round'; g.strokeStyle = '#1d1220'; g.stroke(); g.restore();
  }
  _linea(g, ancho, x0, z0, e) { g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[ancho, '#1d1220'], [ancho * 0.62, '#ff3f8f']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [x, z] of this.ruta) g.lineTo((x - x0) * e, (z - z0) * e); g.stroke(); } }
  /** Mapa completo para el menú de pausa. */
  completo(lienzo, jug, vistos) {
    const d = Math.min(2, devicePixelRatio || 1), cw = lienzo.clientWidth, e = cw / W, h = Math.round(H * e); lienzo.style.height = h + 'px'; lienzo.width = cw * d; lienzo.height = h * d; const g = lienzo.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.drawImage(this.mapa, 0, 0, cw, h); if (this.ruta) this._linea(g, 5, X0, Z0, e);
    const pt = (x, z) => [(x - X0) * e, (z - Z0) * e]; for (const l of LUGARES) { const [x, y] = pt((l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = vistos.has(l.id) ? '#fff7e6' : '#e8327c'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#1d1220'; g.stroke(); }
    for (const m of this.marcas) icono(g, ...pt(m.x, m.z), 0.95, m); g.save(); g.translate(...pt(jug.pos.x, jug.pos.z)); g.rotate(Math.PI - jug.giro); g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#1d1220'; g.stroke(); g.restore();
    return (px, py) => [px / e + X0, py / e + Z0];
  }
}
/** Ficha cuadrada con una letra: M misión, T taller, G garaje, $ tienda... */
function icono(g, x, y, d, m) { const s = 8.5 * d; g.fillStyle = m.color ?? '#ffe23a'; g.strokeStyle = '#1d1220'; g.lineWidth = 1.8 * d; g.beginPath(); g.rect(x - s, y - s, s * 2, s * 2); g.fill(); g.stroke(); g.fillStyle = '#1d1220'; g.font = `700 ${14 * d}px "Barlow Condensed", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.letra, x, y + d); }
