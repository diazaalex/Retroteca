/**
 * RUMBO SONORA. Videojuego 3D de mundo abierto.
 * Punto de entrada: crea el renderizador, construye el mundo, conecta los sistemas y corre el ciclo del juego.
 */
import '@fontsource/bungee/latin-400.css';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './estilos.css';
import * as THREE from 'three';
import { alCambiarConfig, cargarConfig, config, guardarConfig } from './config.js';
import { borrarPartida, cargarPartida, guardarPartida, multa, partida, pesos } from './partida.js';
import { Mundo } from './world/mundo.js';
import { Clima, CLIMAS } from './world/clima.js';
import { Particulas } from './world/particulas.js';
import { LUGARES, TOPES, pavimentado, suelo } from './world/trazo.js';
import { Constructor } from './world/constructor.js';
import { INICIO, Jugador } from './player/jugador.js';
import { geometriaPersonaje } from './player/modelo.js';
import { Camaras } from './camera/camaras.js';
import { Flota } from './vehicles/flota.js';
import { COLORES } from './vehicles/especificaciones.js';
import { Red } from './traffic/red.js';
import { Semaforos } from './traffic/semaforos.js';
import { Trafico } from './traffic/trafico.js';
import { Peatones } from './traffic/peatones.js';
import { Misiones } from './missions/misiones.js';
import { Negocios } from './missions/negocios.js';
import { Sonido } from './audio/sonido.js';
import { Entrada } from './interface/entrada.js';
import { crearTactil } from './interface/tactil.js';
import { Hud } from './interface/hud.js';
import { Menu } from './interface/menu.js';
import { azar } from './util.js';

const $ = (s) => document.querySelector(s), lienzo = $('#juego'), ceder = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); });

/** Autos estacionados junto a la banqueta, lejos de esquinas y topes, y en el centro comercial. */
function estacionar(flota, red) {
  const r = azar(505), tipos = ['compacto', 'sedan', 'compacto', 'suv', 'pickup', 'sedan', 'moto']; let n = 0;
  for (const t of red.tramos) { if (t.ancho > 11 || t.L > 200 || !r.prob(0.62)) continue; const s = r.entre(t.ini + 13, t.L - t.fin - 15), k = r.de(tipos), w = k === 'moto' ? 0.62 : k === 'compacto' ? 1.66 : k === 'sedan' ? 1.8 : 1.94, o = t.ancho / 2 - w / 2 - 0.07, x = t.a.x + t.dx * s - t.dz * o, z = t.a.z + t.dz * s + t.dx * o; if (TOPES.some((q) => Math.hypot(q.x - x, q.z - z) < 7) || Math.hypot(x - 77.4, z - 125.5) < 9 || Math.hypot(x - 87.3, z - 682) < 9 || (Math.abs(x + 35) < 30 && Math.abs(z - 72) < 5)) continue; flota.crear(k, x, z, t.giro, r.de(COLORES), { rin: r.prob(0.8) ? 0xc9ccd0 : 0x26272b, combustible: r.entre(12, 34) }); n++; }
  for (let i = 0; i < 18; i++) if (r.prob(0.5)) { const k = r.de(['compacto', 'sedan', 'suv', 'pickup']); flota.crear(k, 44 - 24.55 + i * 2.9, i % 2 ? 600.4 : 616.6, r.prob(0.5) ? 0 : Math.PI, r.de(COLORES), { combustible: r.entre(12, 34) }); }
  return n;
}

async function iniciar() {
  const entrada = new Entrada(lienzo); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); } catch { $('#b-jugar').textContent = 'Este navegador no tiene WebGL activo'; $('.lema').textContent = 'Activa la aceleración por hardware en la configuración del navegador, o abre el juego en Chrome o Edge.'; $('#carga').hidden = true; return; }
  cargarConfig(renderer.getContext(), entrada.tactil); const continua = cargarPartida(); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92; renderer.shadowMap.type = THREE.PCFShadowMap;
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(58, 1, 0.12, 900);
  // Las letras se cargan antes, porque los letreros de los negocios se pintan con ellas.
  await Promise.race([Promise.all([document.fonts.load('40px Bungee', 'AÁÉÍÓÚÑ'), document.fonts.load('700 40px "Barlow Condensed"'), document.fonts.load('500 20px "Barlow Condensed"')]).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);

  const mundo = new Mundo(escena), col = mundo.col, particulas = new Particulas(escena), clima = new Clima(escena, mundo), red = new Red(), semaforos = new Semaforos(escena, red, mundo.mat, col), flota = new Flota(escena, col, mundo.mat, particulas), jugador = new Jugador(escena, col), camaras = new Camaras(camara, col), trafico = new Trafico(flota, red, col), peatones = new Peatones(escena, flota), hud = new Hud(), sonido = new Sonido(); peatones.red = red; camaras.modo = config.camara === 'primera' ? 'primera' : 'tercera';
  let jugando = false, tienda = false, reloj = 0, escalaAuto = 1, fps = 60, lentos = 0, previo = 0, ultimoDibujo = 0, autoguardado = 12, hubo = false, campana = -1;
  const vestir = () => { jugador.malla.geometry.dispose(); jugador.malla.geometry = geometriaPersonaje({ camisa: partida.ropa.camisa, gorra: partida.ropa.gorra }); };

  const jugar = () => { if (!mundo.listo) return; sonido.iniciar(); sonido.callar(false); jugando = true; tienda = false; menu.cerrar(); entrada.activar(); if (camaras.titulo) { camaras.alInicio(jugador.giro, jugador.pos); camaras.titulo = false; if (!hubo) { hubo = true; if (!continua) hud.aviso('Bienvenido a Nopalera', 'Tu Chapulín está al salir de la plaza'); } } };
  const pausar = (seccion) => { if (jugando) { jugando = false; entrada.desactivar(); menu.abrir(typeof seccion === 'string' ? seccion : 'inicio'); sonido.callar(true); guardar(true); } else if (tienda) salirTienda(); else if (mundo.listo && !camaras.titulo) jugar(); };
  const salirTienda = () => { negocios.cerrar(); camaras.transicion(); jugar(); };
  const guardar = (ya) => { if (!mundo.listo) return; negocios.guardarEstado(); const p = jugador.pos, v = flota.v.find((q) => q.propio); if (!misiones.activa) partida.pos = [+p.x.toFixed(1), +p.z.toFixed(1), +jugador.giro.toFixed(2)]; if (v) partida.posAuto = [+v.pos.x.toFixed(1), +v.pos.z.toFixed(1), +v.giro.toFixed(2)]; partida.hora = +mundo.cielo.hora.toFixed(2); partida.clima = clima.actual; guardarPartida(ya || true); };
  const reaparecer = (x = INICIO.x, z = INICIO.z, g = INICIO.giro) => { if (misiones.activa) misiones.terminar(false, 'Dejaste el trabajo'); jugador.reaparecer(x, z, g); camaras.alInicio(g, jugador.pos); };
  const abrirMapa = () => { const c = $('#mapa'); let a = null; const pinta = () => { hud.mapa.marcas = [...misiones.fichas(), ...negocios.fichas()]; a = hud.mapa.completo(c, jugador, hud.vistos); }; requestAnimationFrame(pinta); c.onclick = (e) => { if (!a) return; const b = c.getBoundingClientRect(), [x, z] = a(e.clientX - b.left, e.clientY - b.top); if (misiones.libre && Math.hypot(misiones.libre.x - x, misiones.libre.z - z) < 25) { misiones.destino(null); $('#destino').textContent = 'Destino borrado.'; } else { misiones.destino(x, z); if (!misiones.activa) hud.mapa.ruta = red.ruta(jugador.pos.x, jugador.pos.z, x, z); $('#destino').textContent = misiones.activa ? 'Al terminar el trabajo verás la ruta a tu destino.' : `Ruta marcada: ${(Red.largo(hud.mapa.ruta) / 1000).toFixed(1)} km. Toca de nuevo para borrarla.`; } pinta(); }; $('#leyenda').innerHTML = [['#ff8a1f', 'P', 'Trabajos'], ['#ff3f8f', 'C', 'Carreras'], ['#ffc04a', 'G', 'Garajes'], ['#8fb8ff', 'T', 'Taller'], ['#c9a0ff', 'B', 'Gasolina'], ['#ffe23a', 'A', 'Agencia'], ['#ff9a5a', '$', 'Comida y ropa']].map(([k, l, t]) => `<li><b style="background:${k}">${l}</b>${t}</li>`).join(''); };
  const menu = new Menu({ jugar, salirTienda, abrirMapa, reaparecer: () => reaparecer(), borrar: () => { borrarPartida(); location.reload(); } });
  const misiones = new Misiones({ escena, red, flota, peatones, trafico, jugador, hud, sonido, col, mapa: hud.mapa, mat: mundo.mat }), negocios = new Negocios({ jugador, flota, menu, hud, sonido, camaras, col, vestir }); misiones.geoCono = mundo.inst.tipos.get('cono').cerca; entrada.alPausar = pausar;
  if (entrada.tactil) { document.body.classList.add('tactil'); $('#tactil').hidden = false; crearTactil(entrada, $('#tactil'), pausar); } vestir(); mundo.cielo.hora = continua ? partida.hora : 9.5; clima.poner(continua && CLIMAS[partida.clima] ? partida.clima : 'despejado', true);

  /* ---------- Vida, golpes y clínica ---------- */
  jugador.dano = (n) => { partida.vida = Math.max(0, partida.vida - n); if (n > 4) { camaras.sacude = Math.min(0.5, n * 0.012); sonido.golpe(Math.min(14, 3 + n * 0.3)); } if (partida.vida <= 0) { const q = multa(150); partida.vida = 100; if (jugador.vehiculo) { const v = jugador.vehiculo; v.modo = 'suelto'; jugador.vehiculo = null; } reaparecer(10.2, 663, -Math.PI / 2); hud.aviso('Clínica San Mezquite', `Te atendieron por ${pesos(q)}`); } };

  /* ---------- Subir, bajar y usar ---------- */
  const subir = (v) => { if (v.modo === 'ia' && v.trafico) { trafico.soltar(v); const q = v.punto(v.esp.W / 2 + 0.7, 0, 0.2); peatones.bajar(q.x, q.z); hud.aviso(v.esp.nombre, 'Se lo pediste prestado al conductor'); } v.conductor = null; v.trafico = null; v.modo = 'jugador'; jugador.subir(v); camaras.transicion(); sonido.puerta(); };
  const bajar = () => { const v = jugador.vehiculo; if (Math.abs(v.vf) > 7) { hud.aviso('Frena primero', 'Vas muy rápido para bajarte'); return; } if (jugador.bajar()) { v.modo = 'suelto'; v.reposo = 0; camaras.transicion(); sonido.puerta(); } else hud.aviso('No hay espacio', 'Mueve el vehículo para poder bajar'); };
  const opcion = () => {
    if (jugador.caido > 0 || misiones.congelar) return null; const v = jugador.vehiculo, m = misiones.cerca(); if (m && (!v || Math.abs(v.vf) < 6)) return [`${m.tipo}: ${m.nombre}`, () => misiones.empezar(m), m]; const n = misiones.activa ? (v ? negocios.cerca() : null) : negocios.cerca(); if (n && (!v || Math.abs(v.vf) < 2) && !(misiones.activa && n.tipo !== 'gas')) return [negocios.verbo(n), () => { jugando = false; tienda = true; entrada.desactivar(); negocios.abrir(n); }]; if (v) return Math.abs(v.vf) < 7 ? ['Bajar', bajar] : null; if (jugador.carga) return null; const c = flota.cercano(jugador.pos); return c ? [`Subir: ${c.esp.nombre}`, () => subir(c)] : null;
  };

  const ajustar = () => { const w = lienzo.clientWidth || innerWidth, h = lienzo.clientHeight || innerHeight, base = config.resolucion * (entrada.tactil ? 1.4 : 1); renderer.setPixelRatio(Math.min(base, Math.max(1, devicePixelRatio || 1)) * (config.resolucionAuto ? escalaAuto : 1)); renderer.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix(); };
  const aplicar = () => { const antes = renderer.shadowMap.enabled; mundo.cielo.configurar(renderer, config); if (antes !== renderer.shadowMap.enabled) escena.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); sonido.volumen(config.volumen); if (!camaras.titulo && config.camara !== camaras.modo) camaras.cambiar(); else camaras.modo = config.camara; ajustar(); }; addEventListener('resize', ajustar); alCambiarConfig(aplicar); aplicar();

  const cuadro = (ahora) => {
    requestAnimationFrame(cuadro); if (config.limiteFps && ahora - ultimoDibujo < 1000 / config.limiteFps - 1.5) return; ultimoDibujo = ahora; const ms = ahora - previo; previo = ahora; if (ms <= 0) return; const dt = Math.min(ms / 1000, 0.05); fps += (1000 / ms - fps) * 0.06; paso(dt); renderer.render(escena, camara);
    // Resolución automática: baja si no alcanza los FPS y vuelve a subir cuando sobra
    if (jugando && config.resolucionAuto && ms < 400) { const meta = config.limiteFps || 50; lentos += fps < meta * 0.85 ? 1 : fps > meta * 1.1 ? -0.5 : 0; if (lentos > 50 && escalaAuto > 0.55) { escalaAuto = Math.max(0.55, escalaAuto * 0.88); lentos = 0; ajustar(); } else if (lentos < -240 && escalaAuto < 1) { escalaAuto = Math.min(1, escalaAuto * 1.08); lentos = 0; ajustar(); } }
  };
  const ctrl = { acel: 0, dir: 0, freno: false }, _foco = new THREE.Vector3(), _dir = new THREE.Vector3();
  /** Un paso completo del juego, sin dibujar. */
  const paso = (dt) => {
    const vivo = jugando || camaras.titulo; if (vivo || tienda) reloj += dt;
    if (jugando) {
      const e = entrada.leer(); e.primera = camaras.enPrimera; if (e.camara) { config.camara = camaras.cambiar(); guardarConfig(); } if (e.libre) hud.aviso(camaras.alternarLibre() ? 'Cámara libre' : 'Cámara automática', 'Cámara'); if (e.mapa) return pausar('mapa');
      const op = opcion(); hud.accion(op ? op[0] : null); if (e.accion && op) { op[1](); if (!jugando) return; }
      const v = jugador.vehiculo, quieto = misiones.congelar; if (v) { ctrl.acel = quieto ? 0 : e.acel; ctrl.dir = quieto ? 0 : e.vira; ctrl.freno = e.mano || quieto; v.gas = Math.abs(ctrl.acel); if (e.enderezar && Math.abs(v.vf) < 4) { const q = red.tramoCerca(v.pos.x, v.pos.z), [x, z] = red.punto(q.t, 9, Math.max(q.t.ini + 6, Math.min(q.t.L - q.t.fin - 8, q.s))); v.colocar(col, x, z, q.t.giro); camaras.alInicio(q.t.giro, v.pos); } } else if (quieto) { e.x = e.y = 0; e.saltar = false; }
      if (!v) jugador.actualizar(e, camaras.yaw, dt); flota.mojado = clima.mojado; flota.actualizar(dt, jugador, ctrl); if (jugador.vehiculo) jugador.actualizar(e, camaras.yaw, dt);
      const g = flota.choque; if (g) { sonido.golpe(g); camaras.sacude = Math.max(camaras.sacude, Math.min(0.6, g * 0.03)); if (v?.esp.dos && g > 8 && jugador.vehiculo) { const q = v.vel.clone(), a = v.giro; if (!jugador.bajar()) { jugador.vehiculo = null; jugador.yVisual = jugador.pos.y; } v.modo = 'suelto'; jugador.pos.y += 0.6; jugador.tumbar(Math.sin(a) * g * 0.35 + q.x * 0.3, Math.cos(a) * g * 0.35 + q.z * 0.3, g); camaras.transicion(); } else if (g > 8) jugador.dano((g - 7) * 2.2); }
      trafico.personas = peatones.p.filter((p) => p.vivo && (p.cruza || p.estado !== 'camina')); trafico.actualizar(dt, camara, jugador); semaforos.actualizar(dt); peatones.actualizar(dt, camara, jugador); if (peatones.golpeado > 3) { sonido.golpe(5); const q = multa(120); hud.aviso('¡Cuidado con la gente!', q ? `Pagaste ${pesos(q)} de curaciones` : 'Se levantó muy enojado'); }
      misiones.actualizar(dt, g); hud.mapa.marcas = [...misiones.fichas(), ...(misiones.activa ? [] : negocios.fichas())]; const mio = flota.v.find((q) => q.propio); if (mio && mio !== jugador.vehiculo) hud.mapa.marcas.push({ x: mio.pos.x, z: mio.pos.z, letra: '●', color: '#35c9dc' });
      clima.actualizar(dt, camara, reloj); if (partida.vida < 100 && jugador.vehiculo === null) partida.vida = Math.min(100, partida.vida + dt * 0.25); camaras.actualizar(jugador, e, dt); entrada.limpiar(); hud.actualizar(jugador, camaras.yaw, fps, `${clima.reloj} · ${CLIMAS[clima.actual][0]}`, dt); autoguardado -= dt; if (autoguardado <= 0) { autoguardado = 12; guardar(); }
      const h = Math.floor(mundo.cielo.hora); if (h !== campana) { if (campana >= 0 && h >= 7 && h <= 21) { const d = Math.hypot(jugador.pos.x + 105, jugador.pos.z - 37); if (d < 160) sonido.campana(1 - d / 170); } campana = h; }
      sonido.actualizar(dt, { vehiculo: jugador.vehiculo, autos: flota.v, pos: jugador.pos, primera: camaras.enPrimera, firme: pavimentado(jugador.pos.x, jugador.pos.z), lluvia: mundo.cielo.lluv, polvo: mundo.cielo.polvo, noche: mundo.cielo.noche, claxon: e.claxon && !!jugador.vehiculo, pitan: trafico.autos.some((a) => a.trafico?.pita && Math.hypot(a.pos.x - jugador.pos.x, a.pos.z - jugador.pos.z) < 30 && Math.sin(reloj * 2.1 + a.id) > 0.9), vel: Math.hypot(jugador.vel.x, jugador.vel.z), enPiso: jugador.enPiso, fase: jugador.anim.fase });
    } else if (camaras.titulo) { jugador.actualizar({ x: 0, y: 0 }, 0, dt); camaras.tercera.paseo(reloj); if (mundo.listo) { trafico.actualizar(dt, camara, jugador); semaforos.actualizar(dt); peatones.actualizar(dt, camara, jugador); clima.tic = 0; clima.actualizar(0, camara, reloj); } }
    else if (tienda && negocios.foco) { const f = negocios.foco, a = (f.persona ? jugador.giro + Math.sin(reloj * 0.4) * 0.7 : reloj * 0.22), k = camara.aspect > 1.1 ? 0.24 : 0; const s = Math.sin(a), c = Math.cos(a); camara.position.set(f.x + s * f.d, Math.max(f.y + f.d * 0.24, suelo(f.x + s * f.d, f.z + c * f.d) + 0.4), f.z + c * f.d); camara.lookAt(f.x - c * f.d * k, f.y - (k ? 0 : f.d * 0.32), f.z + s * f.d * k); if (camara.fov !== 50) { camara.fov = 50; camara.updateProjectionMatrix(); } jugador.huesos.cabeza.scale.setScalar(1); jugador.malla.visible = true; camaras.tercera.fov = 50; }
    camara.updateMatrixWorld(); if (mundo.listo) flota.dibujar(camara, jugador, camaras.enPrimera && !tienda && camaras.mezcla > 0.5 && !camaras.titulo); particulas.actualizar(vivo ? dt : 0, renderer.domElement.height * 0.9); flota.noche = mundo.cielo.noche;
    mundo.actualizar(vivo && !camaras.titulo ? jugador.pos : camaras.titulo ? _foco.copy(camara.position).addScaledVector(camara.getWorldDirection(_dir), 30).setY(0) : camaras.tercera.foco, camara, vivo ? dt : 0, reloj);
  };

  const p0 = continua && partida.pos ? partida.pos : null, cerca = p0 ? { x: p0[0], z: p0[1] } : { x: -30, z: 30 }; if (p0) { jugador.pos.set(p0[0], 0, p0[1]); }
  await mundo.construir({ x: -30, z: 30 }, (v) => menu.avance(v), ceder); if (p0 && p0[1] > 200) while (mundo.pendientes.length) { mundo.pendientes.shift().f(); await ceder(); } void cerca;
  mundo.alCompletar = () => hud.mapa.dibujarCiudad(mundo.marcas); hud.mapa.dibujarCiudad(mundo.marcas); jugador.reaparecer(...(p0 ?? [])); estacionar(flota, red); negocios.exhibir(); negocios.entregar(partida.ultimo, partida.posAuto ?? [-29, 71.6, -Math.PI / 2]); mundo.actualizar(jugador.pos, camara, 0, 0); renderer.compile(escena, camara); if (continua) $('#b-jugar').dataset.t = 'c'; menu.listo(); if (continua) $('#b-jugar').textContent = 'Continuar partida';
  addEventListener('pagehide', () => guardar(true));
  // Acceso para pruebas desde la consola del navegador
  window.rumbo = { mundo, jugador, camaras, camara, escena, renderer, entrada, hud, menu, config, partida, flota, red, trafico, peatones, semaforos, misiones, negocios, clima, sonido, particulas, paso, jugar, pausar, subir, bajar, guardar, LUGARES, Constructor, get tercera() { return camaras.tercera; }, get jugando() { return jugando; }, get fps() { return fps; } };
  requestAnimationFrame((t) => { previo = t; if (!window.__sinCiclo) requestAnimationFrame(cuadro); });
}
iniciar();
