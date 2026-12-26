/**
 * Animación por código. Los pies se colocan con cinemática inversa: durante el apoyo
 * avanzan exactamente a la velocidad del cuerpo (no patinan) y se ajustan a la altura
 * real del piso, por eso el personaje sube escalones, banquetas y cerros pisando bien.
 */
import { MEDIDAS as K } from './modelo.js';
import { amortigua, lim, mezcla, suave, TAU } from '../util.js';

/** Parámetros de zancada: ciclo en metros, fracción de apoyo, alcance al frente y atrás, alzada del pie. */
const PASO = {
  camina: { ciclo: 1.42, apoyo: 0.6, frente: 0.36, alza: 0.075, talon: 0.22, baja: 0.032, rebote: 0.018 },
  corre: { ciclo: 2.95, apoyo: 0.34, frente: 0.36, alza: 0.17, talon: 0.52, baja: 0.075, rebote: 0.05 },
};

export class Animacion {
  constructor(huesos) { this.h = huesos; this.fase = 0; this.mueve = 0; this.corre = 0; this.aire = 0; this.golpe = 0; this.vGolpe = 0; this.pieY = [0, 0]; this.bajaCadera = 0; this.t = 0; this.inclina = 0; this.sube = 0; }

  aterrizar(v) { this.vGolpe -= lim(v * 0.22, 0.25, 1.7); }

  /** Trayectoria del pie en el plano de avance. q = 0..1 del ciclo. Devuelve [z, y, inclinación]. */
  _pie(q, P) {
    const L = P.ciclo * P.apoyo, fin = P.frente - L;
    if (q < P.apoyo) { const t = q / P.apoyo, z = P.frente - L * t, sale = suave(0.62, 1, t), entra = 1 - suave(0, 0.16, t); return [z, sale * sale * 0.115, -0.32 * entra + 0.75 * sale]; }
    const t = (q - P.apoyo) / (1 - P.apoyo), s = t * t * (3 - 2 * t), z = fin + (P.frente - fin) * s;
    return [z, 0.115 * (1 - t) * (1 - t) + P.talon * Math.sin(Math.PI * lim(t * 1.45, 0, 1)) * (1 - t * 0.55) + P.alza * Math.sin(Math.PI * t), mezcla(0.75, -0.32, suave(0.1, 0.95, t)) + P.talon * 0.9 * Math.sin(Math.PI * Math.min(1, t * 1.6))];
  }

  /** est = { vel, enPiso, vy, giro, pisoEn(lado, adelante) -> altura relativa del suelo } */
  actualizar(est, dt) {
    const h = this.h; this.t += dt; const v = est.vel;
    this.mueve = amortigua(this.mueve, est.enPiso ? lim(v / 1.6, 0, 1) : 0, 12, dt); this.corre = amortigua(this.corre, suave(2.7, 5.4, v), 9, dt); this.aire = amortigua(this.aire, est.enPiso ? 0 : 1, est.enPiso ? 18 : 11, dt); this.inclina = amortigua(this.inclina, lim(est.giro * 0.055 * v / 5, -0.2, 0.2), 7, dt);
    const m = this.mueve, c = this.corre, a = this.aire, A = PASO.camina, B = PASO.corre, P = {}; for (const k in A) P[k] = mezcla(A[k], B[k], c);
    if (est.enPiso) this.fase = (this.fase + ((est.sentido ?? 1) * v * dt) / P.ciclo + 1) % 1; const f = this.fase, W = f * TAU, S = Math.sin(W), respira = Math.sin(this.t * 1.7);
    // Resorte de la cadera al caer
    this.vGolpe += (-this.golpe * 190 - this.vGolpe * 20) * dt; this.golpe = lim(this.golpe + this.vGolpe * dt, -0.3, 0.05);

    // Altura del suelo bajo cada pie
    const pies = [0, 1].map((i) => { const q = (f + i * 0.5) % 1, [z, y, p] = this._pie(q, P), lado = i ? -1 : 1, zf = mezcla(i ? -0.05 : 0.07, z, m), piso = est.enPiso ? lim(est.pisoEn(lado * K.xPierna, zf), -0.42, 0.42) : 0; this.pieY[i] = amortigua(this.pieY[i], piso, 22, dt); return { z: zf, y: y * m, p: p * m, lado }; });
    const mas = Math.min(this.pieY[0], this.pieY[1]); this.bajaCadera = amortigua(this.bajaCadera, Math.min(0, mas) * 0.9, 14, dt); this.sube = amortigua(this.sube, lim(est.pisoEn(0, 0.45) - est.pisoEn(0, -0.3), -0.4, 0.4) * m, 6, dt);

    const bob = m * P.rebote * Math.cos(W * 2 + (c > 0.5 ? 2.6 : 0.4)), cad = -mezcla(0.008, P.baja, m) + bob + this.bajaCadera + this.golpe + respira * 0.003 * (1 - m) - a * 0.02;
    h.cadera.position.set(Math.sin(W + 0.5) * 0.016 * m * (1 - c * 0.5) + (1 - m) * 0.012, 0.95 + cad, m * c * 0.02);
    const gC = S * mezcla(0.1, 0.17, c) * m; this.desvio = amortigua(this.desvio ?? 0, est.desvio ?? 0, 10, dt); const dv = this.desvio * m; h.cadera.rotation.set(0, -gC + dv, Math.cos(W) * 0.045 * m + this.inclina * 0.5);

    pies.forEach((q, i) => {
      const l = i ? 'D' : 'I'; let z = q.z, y = q.y + K.tobillo + this.pieY[i], pitch = q.p;
      // En el aire: una pierna adelante recogida y la otra atrás
      const sub = suave(-3, 3, est.vy), za = i ? mezcla(-0.12, -0.3, sub) : mezcla(0.16, 0.26, sub), ya = i ? mezcla(0.14, 0.26, sub) : mezcla(0.12, 0.36, sub); z = mezcla(z, za, a); y = mezcla(y, ya + K.tobillo, a); pitch = mezcla(pitch, i ? 0.7 : 0.25, a);
      const yC = h.cadera.position.y - 0.02, dy = y - yC, dz = z - h.cadera.position.z, D = lim(Math.hypot(dy, dz), 0.3, K.muslo + K.pantorrilla - 0.002), ang = Math.atan2(dz, -dy);
      const b = Math.acos(lim((K.muslo ** 2 + D * D - K.pantorrilla ** 2) / (2 * K.muslo * D), -1, 1)), r = Math.PI - Math.acos(lim((K.muslo ** 2 + K.pantorrilla ** 2 - D * D) / (2 * K.muslo * K.pantorrilla), -1, 1));
      h['muslo' + l].rotation.set(-(ang + b), gC, -h.cadera.rotation.z + q.lado * 0.03 * (1 - m)); h['pantorrilla' + l].rotation.set(r, 0, 0); h['pie' + l].rotation.set(-(r - ang - b) + pitch - this.sube * 0.0, 0, 0);
    });

    // Tronco: se inclina al correr, gira al contrario de la cadera y respira
    const lean = m * mezcla(0.045, 0.2, c) + this.sube * 0.35 + a * 0.1 - this.golpe * 1.1; h.espalda.rotation.set(lean * 0.5 + respira * 0.006, gC * 0.9 - dv, -h.cadera.rotation.z * 0.6 + this.inclina * 0.4); h.pecho.rotation.set(lean * 0.5 - respira * 0.012, gC * 1.1, this.inclina * 0.3 - Math.cos(W) * 0.02 * m);
    const mira = (1 - m) * (Math.sin(this.t * 0.37) * 0.35 * suave(0.2, 0.8, Math.sin(this.t * 0.21))); h.cuello.rotation.set(-lean * 0.45, -gC * 0.5 + mira * 0.4, 0); h.cabeza.rotation.set(-lean * 0.45 + respira * 0.008, -gC * 0.5 + mira * 0.6, -this.inclina * 0.5);

    // Brazos opuestos a las piernas
    for (const [l, s] of [['I', 1], ['D', -1]]) {
      const k = -Math.cos(W + (s > 0 ? 0 : Math.PI) + 0.25), amp = mezcla(0.38, 0.78, c) * m, codo = mezcla(0.16 + 0.05 * respira * (1 - m), mezcla(0.32 + 0.16 * Math.max(0, k), 1.62 + 0.25 * k, c), m);
      h['brazo' + l].rotation.set(mezcla(-(k * amp) + mezcla(0.03, 0.12, c) * m - lean * 0.6, -0.55 - 0.25 * s, a), mezcla(0, -s * 0.2, c * m), s * mezcla(mezcla(0.085, 0.13, m), 0.72, a)); h['antebrazo' + l].rotation.set(-mezcla(codo, 0.85, a), 0, -s * 0.16 * c * m); h['mano' + l].rotation.set(-0.08, 0, s * 0.05);
    }
  }

  /** Pose de manejo. giro = -1..1 del volante; moto = montado e inclinado al frente. */
  sentado(giro, moto, dt) {
    const h = this.h; this.t += dt; const r = Math.sin(this.t * 1.7) * 0.01; this.mueve = this.corre = this.aire = 0; h.cadera.position.set(0, 0.95, 0);
    h.cadera.rotation.set(moto ? 0.28 : -0.2, 0, 0); h.espalda.rotation.set(moto ? 0.14 : 0.06, 0, 0); h.pecho.rotation.set((moto ? 0.12 : 0.04) + r, -giro * 0.06, 0); h.cuello.rotation.set(moto ? -0.26 : 0.03, -giro * 0.12, 0); h.cabeza.rotation.set(moto ? -0.24 : 0.02, -giro * 0.18, 0);
    for (const [l, s] of [['I', 1], ['D', -1]]) {
      h['muslo' + l].rotation.set(moto ? -1.5 : -1.32, 0, s * (moto ? 0.26 : 0.1)); h['pantorrilla' + l].rotation.set(moto ? 1.62 : 1.02, 0, 0); h['pie' + l].rotation.set(moto ? -0.35 : 0.35, 0, 0);
      const g = giro * s * 0.32; h['brazo' + l].rotation.set(moto ? -1.0 - g * 0.35 : -0.92 + g, 0, s * (moto ? 0.24 : 0.02)); h['antebrazo' + l].rotation.set(moto ? -0.42 : -0.78, 0, -s * (moto ? 0.02 : 0.16)); h['mano' + l].rotation.set(0.1, 0, 0);
    }
  }
  /** Brazos cargando una caja. Se aplica encima de la caminata. */
  cargando() { for (const [l, s] of [['I', 1], ['D', -1]]) { this.h['brazo' + l].rotation.set(-0.5, 0, s * 0.05); this.h['antebrazo' + l].rotation.set(-1.05, 0, -s * 0.1); } }
}
