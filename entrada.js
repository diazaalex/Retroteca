/** Entradas del jugador: teclado, ratón (bloqueado o arrastrando) y táctil, unificadas en un solo estado. */
const MANTENER = { KeyW: 'arriba', ArrowUp: 'arriba', KeyS: 'abajo', ArrowDown: 'abajo', KeyA: 'izq', ArrowLeft: 'izq', KeyD: 'der', ArrowRight: 'der', ShiftLeft: 'correr', ShiftRight: 'correr', Space: 'mano', KeyH: 'claxon' };
const PULSO = { Space: 'saltar', KeyE: 'accion', KeyV: 'camara', KeyC: 'libre', KeyR: 'enderezar', KeyM: 'mapa' };

export class Entrada {
  constructor(lienzo) {
    this.lienzo = lienzo; this.tactil = matchMedia('(pointer: coarse)').matches; this.activa = false; this.k = {}; this.palanca = { x: 0, y: 0 }; this.pedal = { gas: 0, freno: 0, mano: 0, claxon: 0 }; this.correrTactil = false; this.pulsos = new Set();
    this.estado = { x: 0, y: 0, dx: 0, dy: 0, rueda: 0 }; this.alPausar = null; this.conBloqueo = 'requestPointerLock' in lienzo && !this.tactil; this.arrastra = null;
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !e.repeat) { if (!this.bloqueado) this.alPausar?.(); return; } if (!this.activa || e.ctrlKey || e.metaKey) return;
      if (MANTENER[e.code]) { this.k[MANTENER[e.code]] = true; e.preventDefault(); } if (PULSO[e.code]) { if (!e.repeat) this.pulsos.add(PULSO[e.code]); e.preventDefault(); }
    });
    addEventListener('keyup', (e) => { if (MANTENER[e.code]) this.k[MANTENER[e.code]] = false; });
    addEventListener('blur', () => { this.soltar(); if (this.activa) this.alPausar?.(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.activa) this.alPausar?.(); });
    // Con el ratón bloqueado el navegador usa ESC para soltarlo: ese aviso abre la pausa.
    document.addEventListener('pointerlockchange', () => { if (!this.bloqueado && this.activa) this.alPausar?.(); });
    document.addEventListener('mousemove', (e) => { if (!this.activa) return; if (this.bloqueado || this.arrastra === 'raton') { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) { this.estado.dx += e.movementX; this.estado.dy += e.movementY; } } });
    lienzo.addEventListener('mousedown', () => { if (!this.activa || this.tactil) return; if (!this.bloqueado) { this.arrastra = 'raton'; this.bloquear(); } });
    addEventListener('mouseup', () => { this.arrastra = null; });
    lienzo.addEventListener('wheel', (e) => { if (this.activa) { this.estado.rueda += Math.max(-300, Math.min(300, e.deltaY)); e.preventDefault(); } }, { passive: false }); lienzo.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  get bloqueado() { return document.pointerLockElement === this.lienzo; }
  /** Si el navegador no permite bloquear el ratón, el juego sigue: se gira arrastrando. */
  bloquear() { if (!this.conBloqueo) return; try { const p = this.lienzo.requestPointerLock(); p?.catch?.(() => {}); } catch { /* se usa el arrastre */ } }
  activar() { this.activa = true; this.soltar(); this.bloquear(); }
  desactivar() { this.activa = false; this.soltar(); if (this.bloqueado) document.exitPointerLock(); }
  soltar() { this.k = {}; this.palanca.x = this.palanca.y = 0; this.pedal = { gas: 0, freno: 0, mano: 0, claxon: 0 }; this.pulsos.clear(); this.arrastra = null; this.limpiar(); }
  leer() {
    const k = this.k, e = this.estado, d = this.pedal; let x = (k.der ? 1 : 0) - (k.izq ? 1 : 0), y = (k.arriba ? 1 : 0) - (k.abajo ? 1 : 0); e.acel = y || d.gas - d.freno; const n = Math.hypot(x, y); e.vira = x || Math.sign(this.palanca.x) * Math.abs(this.palanca.x) ** 1.4; if (n > 1) { x /= n; y /= n; }
    e.x = x || this.palanca.x; e.y = y || this.palanca.y; e.correr = !!k.correr || this.correrTactil; e.mano = !!k.mano || !!d.mano; e.claxon = !!k.claxon || !!d.claxon; for (const p of ['saltar', 'accion', 'camara', 'libre', 'enderezar', 'mapa']) e[p] = this.pulsos.has(p); this.pulsos.clear(); return e;
  }
  limpiar() { this.estado.dx = this.estado.dy = this.estado.rueda = 0; }
}
