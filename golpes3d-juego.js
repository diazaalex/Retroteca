// TRES GOLPES 3D - reglas del juego (sin gráficos). Un paso = 1/60 de segundo. Unidades: 16 = una celda.
const PI2 = Math.PI * 2, abs = Math.abs, hyp = Math.hypot;
export const NOMBRES = ['TOÑO', 'VERA', 'MACARIO'], ESTILO = ['tono', 'vera', 'macario', 'hombre', 'mujer', 'senor', 'policia', 'maton', 'rivas'];
export const AUTOS = [ // aceleración, velocidad, giro, resistencia, masa, medio largo
  { acc: .066, max: 2.7, giro: 5, hp: 100, masa: 10, lar: 13, n: 'CAPORAL' }, { acc: .066, max: 2.7, giro: 5, hp: 100, masa: 10, lar: 13, n: 'LIBRE' },
  { acc: .09, max: 3.25, giro: 5, hp: 130, masa: 11, lar: 14, n: 'PATRULLA' }, { acc: .055, max: 2.35, giro: 6, hp: 80, masa: 8, lar: 11.5, n: 'ESCARABAJO' },
  { acc: .11, max: 3.75, giro: 6, hp: 90, masa: 9, lar: 13.5, n: 'CENTELLA' }, { acc: .07, max: 2.65, giro: 5, hp: 130, masa: 13, lar: 15, n: 'MULA 4X4' },
  { acc: .058, max: 2.4, giro: 4, hp: 120, masa: 13, lar: 14, n: 'COMBI' }, { acc: .05, max: 2.1, giro: 4, hp: 240, masa: 22, lar: 15.5, n: 'BLINDADO' },
  { acc: .055, max: 2.35, giro: 4, hp: 240, masa: 20, lar: 16, n: 'TONELADA' }, { acc: .086, max: 3.2, giro: 5, hp: 150, masa: 12, lar: 14.5, n: 'LICENCIADO' }];
const UMB = [0, 8, 40, 90, 160, 240], DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], DN = [1, 8, -1, -8], CUA = Math.PI / 2;
const dif = (a, b) => { let d = (a - b) % PI2; if (d > Math.PI) d -= PI2; if (d < -Math.PI) d += PI2; return d; };
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export function crea(D, guardado) {
  const W = D.w, FL = typeof D.flags === 'string' ? b64(D.flags) : D.flags, ev = [];
  const G = { t: 0, ev, car: [], ped: [], bal: [], cos: [], ui: null, msg: '', msgT: 0, obj: '', objT: 0, zona: '', mis: 0, activa: false, fin: 0, dinero: 0, quien: 0, hora: 0, horaT: 6000, radio: 0, musica: 0,
    estr: 0, calor: 0, visto: 0, reloj: 0, mcar: null, blanco: null, bl: [0, 0], gon: false, gx: 0, gy: 0, gr: 0, masc: 0, fallos: 0, taxi: 0, sinPoli: false,
    J: { x: 0, y: 0, a: 0, z: 0, vz: 0, ani: 0, golpe: 0, tiro: 0, rec: 0, inv: 0, arr: 0, c: null, turbo: 1, usaTurbo: false, corre: 0 },
    pj: [0, 1, 2].map(i => ({ x: 0, y: 0, hp: i === 2 ? 130 : 100, mhp: i === 2 ? 130 : 100, balas: 0, metra: 0, arma: 0 })) };
  const J = G.J, car = G.car, ped = G.ped, rnd = n => Math.floor(Math.random() * n), L = D.lugar;
  const emite = (k, x, y, v) => ev.push({ k, x, y, v }), suena = (s, x, y, v) => emite('s:' + s, x, y, v);
  const aviso = s => { G.msg = s; G.msgT = 170; }, objetivo = t => { G.obj = t || ''; G.objT = t ? 480 : 0; };
  const cel = (x, y) => (x < 0 || y < 0 || x >= 2560 || y >= 2560) ? 1 : FL[(y >> 4) * W + (x >> 4)], solido = (x, y) => (cel(x, y) & 3) > 0, solP = (x, y) => solido(x, y) && !(opc.pl && !opc.pl.pie(x, y)), solB = (x, y) => solido(x, y) && !(opc.pl && !opc.pl.muro(x, y));
  const distJ = o => abs(o.x - J.x) + abs(o.y - J.y);
  // visible: a la vista de la cámara (para no aparecer cosas enfrente)
  const visible = (x, y, m = 0) => { const d = hyp(x - J.x, y - J.y); if (d < 130 + m) return true; if (d > 560) return false; return abs(dif(Math.atan2(y - J.y, x - J.x), G.mira ?? J.a)) < .85; };
  // ---------- calles y GPS ----------
  const NX = i => D.nx[i] * 16 + 32, NY = j => D.ny[j] * 16 + 32, nx = n => NX(n & 7), ny = n => NY(n >> 3);
  const hay = (n, d) => { const i = n & 7, j = n >> 3; return d === 0 ? i < 7 && !!D.hE[j * 8 + i] : d === 1 ? j < 7 && !!D.vE[j * 8 + i] : d === 2 ? i > 0 && !!D.hE[j * 8 + i - 1] : j > 0 && !!D.vE[(j - 1) * 8 + i]; };
  const largo = (n, m) => abs(nx(n) - nx(m)) + abs(ny(n) - ny(m));
  function banda(x, y) {
    let bi = -1, bj = -1, mejor = 1e9, r = null;
    for (let i = 0; i < 8; i++) { const X = D.nx[i] * 16, Y = D.ny[i] * 16; if (x >= X - 52 && x < X + 116) bi = i; if (y >= Y - 60 && y < Y + (i === 7 ? 330 : 116)) bj = i; }
    if (bj >= 0) for (let i = 0; i < 7; i++) if (D.hE[bj * 8 + i] && x >= NX(i) - 20 && x <= NX(i + 1) + 20) { const q = abs(y - NY(bj)); if (q < mejor) { mejor = q; r = [bj * 8 + i, bj * 8 + i + 1, 1]; } }
    if (bi >= 0) for (let j = 0; j < 7; j++) if (D.vE[j * 8 + bi] && y >= NY(j) - 20 && y <= NY(j + 1) + 20) { const q = abs(x - NX(bi)); if (q < mejor) { mejor = q; r = [j * 8 + bi, j * 8 + bi + 8, 1]; } }
    if (r) return r;
    for (let n = 0; n < 64; n++) { const q = abs(x - nx(n)) + abs(y - ny(n)); if (q < mejor) { mejor = q; r = [n, n, 0]; } }
    return r;
  }
  function ruta(r, x, y) {
    r.x = x; r.y = y; r.d = new Float64Array(64).fill(1e9); const [a, b, k] = r.b = banda(x, y); r.f = !k;
    r.d[a] = abs(x - nx(a)) + abs(y - ny(a)); r.d[b] = abs(x - nx(b)) + abs(y - ny(b)); const q = [a, b];
    while (q.length) { const n = q.shift(); for (let d = 0; d < 4; d++) if (hay(n, d)) { const m = n + DN[d], v = r.d[n] + largo(n, m); if (v < r.d[m]) { r.d[m] = v; q.push(m); } } }
    return r;
  }
  function guia(r, x, y) { // [x, y, directo, nodo]
    const [a, b, k] = banda(x, y), [c, e] = r.b, m = abs(x - r.x) + abs(y - r.y);
    if ((a === c && b === e) || m < 110 || (c === e && r.f && m < r.d[c] + 60)) return [r.x, r.y, 1, -1];
    const da = abs(x - nx(a)) + abs(y - ny(a)), db = abs(x - nx(b)) + abs(y - ny(b)); let n = (!k || da + r.d[a] <= db + r.d[b]) ? a : b; const dn = n === a ? da : db;
    if (dn < 44) {
      if (n === c || n === e) { const o = n === c ? e : c; if (c === e || r.d[n] <= largo(n, o)) return [r.x, r.y, 1, -1]; }
      let bm = -1, bq = r.d[n]; for (let d = 0; d < 4; d++) if (hay(n, d)) { const q = n + DN[d], v = r.d[q] + largo(n, q); if (v <= bq + 4 && r.d[q] < r.d[n]) { bq = v; bm = q; } } if (bm >= 0) n = bm;
    }
    return [nx(n), ny(n), 0, n];
  }
  function camino() { // puntos de la ruta para el mapa
    if (!G.gon || !rG.d) return []; const p = [[J.x, J.y]]; let [x, y, di, n] = guia(rG, J.x, J.y), k = 0;
    while (!di && k++ < 24) { p.push([x, y]); const [c, e] = rG.b; if (n === c || n === e) { const o = n === c ? e : c; if (c === e || rG.d[n] <= largo(n, o)) break; } let bm = -1, bq = 1e9; for (let d = 0; d < 4; d++) if (hay(n, d)) { const q = n + DN[d], v = rG.d[q] + largo(n, q); if (v < bq && rG.d[q] < rG.d[n]) { bq = v; bm = q; } } if (bm < 0) break; n = bm; x = nx(n); y = ny(n); }
    p.push([G.gx, G.gy]); return p;
  }
  const rJ = {}, rG = {}; ruta(rJ, 100, 100); ruta(rG, 100, 100);
  function meta(x, y, r) { if (!G.gon || abs(G.gx - x) + abs(G.gy - y) > 40) ruta(rG, x, y); G.gx = x; G.gy = y; G.gr = r; G.gon = true; }
  // ---------- autos ----------
  const Q8 = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
  function cabe(x, y, a, l) { const c = Math.cos(a), s = Math.sin(a); for (const [p, q] of Q8) if (solido(x + p * l * c - q * 5.5 * s, y + p * l * s + q * 5.5 * c)) return false; return true; }
  function autoNuevo(tipo, x, y, a, pal, drv) {
    if (car.length >= 16) { const i = car.findIndex(c => c !== J.c && !c.mis && !visible(c.x, c.y)); if (i < 0) return null; car.splice(i, 1); }
    const c = { x, y, vx: 0, vy: 0, a, tipo, pal, drv, hp: AUTOS[tipo].hp, nodo: 0, d: 0, fase: 0, mis: false, ruina: false, espera: 0, atasco: 0, rev: 0, fuego: 0, vol: 0, id: ++autoNuevo.n }; car.push(c); return c;
  }
  autoNuevo.n = 0;
  const vel = c => c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
  function pon(q, x, y) { G.quien = q; Object.assign(J, { x, y, acc: null, sale: 0, c: null, ani: 0, inv: 60, rec: 0, arr: 0, turbo: 1, z: 0, vz: 0, golpe: 0, tiro: 0 }); }
  function crimen(n) { if (G.activa && n < 5) return; ponCalor(G.calor + n); }
  function ponCalor(n) { if (G.sinPoli) n = 0; G.calor = lim(n, 0, 300); let e = 0; while (e < 5 && G.calor >= UMB[e + 1]) e++; if (e > G.estr) suena('estrella'); G.estr = e; G.visto = 0; }
  function tira(t, x, y, mis) { G.cos.push({ t, x, y, mis: !!mis, n: 0, v: 0 }); }
  function ko(p, mio) {
    if (p.est === 'ko') return; if (p.est === 'poli') { if (mio) crimen(28); } else if (p.est !== 'foe' && mio) crimen(9);
    if (p.est === 'foe' && rnd(3) === 0) tira(rnd(2) ? 'balas' : 'vida', p.x, p.y); else if (p.est !== 'poli' && rnd(3) === 0) tira('dinero', p.x, p.y);
    p.est = 'ko'; p.t = 900; p.hp = 0; p.kv = [p.dx || 0, p.dy || 0]; suena('caida', p.x, p.y);
  }
  function danar(c, d) { if (c.ruina) return; c.hp -= d; if (c.hp <= 0 && !c.fuego) { c.hp = 0; if (c.drv === 'huye') return; c.fuego = c === J.c ? 200 : 90; if (c === J.c) aviso('¡Se quema! ¡Bájate!'); } }
  function explota(c) {
    const { x, y } = c; c.ruina = true; c.fuego = 0; c.drv = null; c.vx = c.vy = 0; c.rev = 700; suena('boom', x, y); emite('boom', x, y);
    if (J.c === c) { baja(); herir(200); } else if (!J.c && distJ(c) < 44) herir(45);
    for (const p of ped) if (abs(p.x - x) + abs(p.y - y) < 40) ko(p); for (const o of car) if (o !== c && abs(o.x - x) + abs(o.y - y) < 46) danar(o, 45);
  }
  function fisica(c, gas, vol, freno) {
    const T = AUTOS[c.tipo]; let cs = Math.cos(c.a), sn = Math.sin(c.a), f = c.vx * cs + c.vy * sn, l = -c.vx * sn + c.vy * cs, m = T.max; const tur = c === J.c && J.usaTurbo; if (tur) m += .9;
    const esp = abs(f); let da = vol * T.giro * .0135 * Math.min(1, esp / .8) / (1 + esp * .22); if (f < 0) da = -da; c.vol += (vol - c.vol) * .2;
    if (da) { if (cabe(c.x, c.y, c.a + da, T.lar) || !cabe(c.x, c.y, c.a, T.lar)) c.a += da; else for (const [i, j] of Q8) if (cabe(c.x + i * 1.6, c.y + j * 1.6, c.a + da, T.lar)) { c.a += da; c.x += i * 1.6; c.y += j * 1.6; break; } }
    f += T.acc * gas; if (tur) f += .08; if (!gas) f -= f / 64; if (freno) f -= lim(f, -.13, .13); if (f > m) f -= Math.max(.03, (f - m) / 8); if (f < -1.1) f = -1.1;
    if (abs(l) > .55 && (G.t & 3) === 0) { suena('llanta', c.x, c.y); emite('humo', c.x - cs * 10, c.y - sn * 10, .4); } l *= freno && esp > 1.2 ? .95 : .86;
    cs = Math.cos(c.a); sn = Math.sin(c.a); c.vx = f * cs - l * sn; c.vy = f * sn + l * cs; const x = c.x + c.vx, y = c.y + c.vy, a = c.a, R = T.lar;
    if (cabe(x, y, a, R) || !cabe(c.x, c.y, a, R)) { c.x = x; c.y = y; }
    else { const v = hyp(c.vx, c.vy); if (v > 1.2) { emite('abolla', c.x + c.vx / v * R, c.y + c.vy / v * R, { id: c.id, v }); suena('choque', c.x, c.y, v); danar(c, (v - .9) * (c.drv === 'yo' ? 3 : 2)); emite('chispas', c.x + cs * R, c.y + sn * R, 5); }
      if (cabe(x, c.y, a, R)) { c.x = x; c.vy *= -.25; c.vx *= .88; } else if (cabe(c.x, y, a, R)) { c.y = y; c.vx *= -.25; c.vy *= .88; } else { c.vx *= -.25; c.vy *= -.25; } }
    c.x = lim(c.x, 24, 2536); c.y = lim(c.y, 24, 2536);
  }
  function hacia(c, tx, ty, max) {
    const da = dif(Math.atan2(ty - c.y, tx - c.x), c.a), v = vel(c); if (c.rev > 0) { c.rev--; fisica(c, -.8, da > 0 ? -1 : 1, 0); return; }
    let m = max; if (abs(da) > .6) m = Math.min(m, 1.25); if (abs(da) > 1.7) m = Math.min(m, .75); fisica(c, v < m ? 1 : 0, lim(da * 2.4, -1, 1), v > m + .2);
    if (abs(v) < .2) { if (++c.atasco > 45) { c.atasco = 0; c.rev = 34; } } else c.atasco = 0;
  }
  const carril = (n, d, entra) => { const s = entra ? -40 : 40; return [nx(n) + DX[d] * s - DY[d] * 15, ny(n) + DY[d] * s + DX[d] * 15]; };
  function eligeDir(n, d, huye) { const o = [0, 1, 2, 3].filter(e => e !== ((d + 2) & 3) && hay(n, e)); if (!o.length) return (d + 2) & 3; if (!huye) return o[rnd(o.length)]; let b = o[0], bq = -1; for (const e of o) { const m = n + DN[e], q = abs(nx(m) - J.x) + abs(ny(m) - J.y) + rnd(260) + (e === d ? 160 : 0); if (q > bq) { bq = q; b = e; } } return b; }
  function libreFrente(c) {
    const cs = Math.cos(c.a), sn = Math.sin(c.a), v = (o, R, A) => { const dx = o.x - c.x, dy = o.y - c.y; if (abs(dx) > 52 || abs(dy) > 52) return false; const f = dx * cs + dy * sn; return f > 4 && f < R && abs(-dx * sn + dy * cs) < A; };
    for (const o of car) if (o !== c && v(o, 46, 13)) return false; for (const p of ped) if (p.est !== 'ko' && v(p, 34, 11)) return false; return J.c || !v(J, 36, 12);
  }
  function sigueCalle(c, max, huye) {
    let [tx, ty] = carril(c.nodo, c.d, !c.fase); const dx = tx - c.x, dy = ty - c.y, ad = dx * DX[c.d] + dy * DY[c.d], m = abs(dx) + abs(dy);
    if (m < 20 || (ad < 4 && m < 60)) { if (!c.fase) { c.d = eligeDir(c.nodo, c.d, huye); c.fase = 1; } else { c.nodo += DN[c.d]; c.fase = 0; } [tx, ty] = carril(c.nodo, c.d, !c.fase); } hacia(c, tx, ty, max);
  }
  function enCalle(c) { const [a, b] = banda(c.x, c.y); let d = Math.round(c.a / CUA) & 3; if (a === b) { for (let k = 0; k < 4; k++) if (hay(a, (d + k) & 3)) { d = (d + k) & 3; break; } c.nodo = a; c.d = d; c.fase = 1; return; } if (b === a + 1) { if (d & 1) d = 0; c.nodo = d === 0 ? b : a; } else { if (!(d & 1)) d = 1; c.nodo = d === 1 ? b : a; } c.d = d; c.fase = 0; }
  function iaAuto(c) {
    if (c.ruina) { c.vx = c.vy = 0; if (--c.rev <= 0 && !visible(c.x, c.y)) c.fuera = true; return; } if (!c.drv) { fisica(c, 0, 0, 1); return; } const dj = distJ(c);
    if (c.drv === 'traf') { const ok = libreFrente(c); if (!ok && c.espera < 250) { if (++c.espera === 90) suena('claxon', c.x, c.y); fisica(c, 0, 0, 1); return; } if (ok) c.espera = 0; else if ((G.t & 15) === 0 && ++c.espera > 254) c.espera = 0; sigueCalle(c, 1.25, 0); return; }
    if (c.drv === 'huye') { if (c.hp <= 0) { fisica(c, 0, 0, 1); return; } sigueCalle(c, dj > 420 ? 1 : dj > 240 ? 1.65 : 2.1, 1); return; }
    if (c.drv === 'poli') {
      if (!G.estr) { c.drv = 'traf'; enCalle(c); return; } let [tx, ty] = guia(rJ, c.x, c.y); if (dj < 150) { tx = J.x; ty = J.y; }
      if (J.c && dj < 52 && J.lento > 8 && J.lento <= 150) { fisica(c, 0, 0, 1); return; }
      if ((!J.c || J.lento > 150) && dj < 84) { fisica(c, 0, 0, 1); if (abs(vel(c)) < .25 && !c.espera) { c.espera = 1; if (ped.filter(p => p.est === 'poli').length < Math.min(G.estr, 3)) { const an = c.a - CUA, p = pedNuevo('poli', 6, c.x + Math.cos(an) * 13, c.y + Math.sin(an) * 13); p.hp = 40; p.arma = G.estr >= 2 ? 1 : 0; if (solido(p.x, p.y)) { p.x = c.x; p.y = c.y; } suena('puerta', c.x, c.y); } } return; }
      if (J.c && !J.lento) c.espera = 0; hacia(c, tx, ty, dj < 70 ? (J.c ? abs(vel(J.c)) : 0) + 1 : [2, 2.2, 2.35, 2.55, 2.8, 3][G.estr]);
    }
  }
  function choques() {
    for (let i = 0; i < car.length; i++) for (let j = i + 1; j < car.length; j++) {
      const a = car[i], b = car[j]; let dx = b.x - a.x, dy = b.y - a.y; if (abs(dx) > 30 || abs(dy) > 30) continue; const ca = Math.cos(a.a), sa = Math.sin(a.a), cb = Math.cos(b.a), sb = Math.sin(b.a); let best = 1e9, bx = 0, by = 0;
      for (let p = -7; p <= 7; p += 7) for (let q = -7; q <= 7; q += 7) { const ex = dx + q * cb - p * ca, ey = dy + q * sb - p * sa, d = ex * ex + ey * ey; if (d < best) { best = d; bx = ex; by = ey; } }
      if (best >= 169) continue; let d = Math.sqrt(best); if (d < .3) { bx = dx || 1; by = dy; d = hyp(bx, by); } const ux = bx / d, uy = by / d, pen = Math.max(0, 13 - d), ma = a.ruina ? 40 : AUTOS[a.tipo].masa, mb = b.ruina ? 40 : AUTOS[b.tipo].masa, pa = pen * mb / (ma + mb), pb = pen - pa;
      if (cabe(a.x - ux * pa, a.y - uy * pa, a.a, AUTOS[a.tipo].lar)) { a.x -= ux * pa; a.y -= uy * pa; } if (cabe(b.x + ux * pb, b.y + uy * pb, b.a, AUTOS[b.tipo].lar)) { b.x += ux * pb; b.y += uy * pb; }
      const rv = (a.vx - b.vx) * ux + (a.vy - b.vy) * uy; if (rv <= 0) continue; const im = rv * 1.25, ia = im * mb / (ma + mb), ib = im - ia; a.vx -= ia * ux; a.vy -= ia * uy; b.vx += ib * ux; b.vy += ib * uy;
      if (rv > .42) { const dm = rv * 16; emite('abolla', a.x + ux * 7 + dx * .15, a.y + uy * 7 + dy * .15, { id: a.id, v: rv }); emite('abolla', b.x - ux * 7 - dx * .15, b.y - uy * 7 - dy * .15, { id: b.id, v: rv }); suena('choque', a.x, a.y, rv); emite('chispas', a.x + dx / 2, a.y + dy / 2, 6); const o = a === J.c ? b : b === J.c ? a : null; if (o) { danar(J.c, dm / (o.drv === 'huye' ? 9 : 6)); danar(o, o.drv === 'huye' ? dm + 3 : dm / 2); emite('sacude', 0, 0, Math.min(3, rv)); if (o.drv === 'poli' && rv > 1) crimen(5); else if (o.drv === 'traf' && rv > 1.15) crimen(1); } else if (a.drv !== 'huye' && b.drv !== 'huye') { danar(a, dm / 8); danar(b, dm / 8); } }
    }
  }
  // ---------- policía ----------
  function policia() {
    if (!G.estr) { if (G.calor && (G.t & 255) === 0) G.calor--; return; } let n = 0, cerca = false; for (const c of car) if (c.drv === 'poli') { n++; if (distJ(c) < 170) cerca = true; } for (const p of ped) if (p.est === 'poli' && distJ(p) < 150) cerca = true; G.cerca = cerca;
    if (cerca) G.visto = 0; else if (++G.visto > (G.quien === 1 ? 130 : 210)) { ponCalor(UMB[G.estr] - 1); if (!G.estr) aviso('Los perdiste.'); }
    if (n < [0, 1, 2, 2, 3, 4][G.estr] && G.t % 90 === 0) { let bq = 900, bn = -1; for (let k = 0; k < 64; k++) { const x = nx(k), y = ny(k), q = abs(x - J.x) + abs(y - J.y) + rnd(150); if (q > 260 && !visible(x, y, 40) && q < bq) { bq = q; bn = k; } } if (bn >= 0) autoNuevo(2, nx(bn), ny(bn), Math.round(Math.atan2(J.y - ny(bn), J.x - nx(bn)) / CUA) * CUA, 11, 'poli'); }
  }
  // ---------- jugador ----------
  function herir(d) { if (J.inv > 0) return; if (G.quien === 2) d /= 2; const p = G.pj[G.quien]; p.hp = Math.max(0, p.hp - d); J.inv = d > 8 ? 18 : 6; J.sinDano = 0; suena('golpe', J.x, J.y); emite('dano'); }
  function baja() { const c = J.c; if (!c) return; for (const [k, r] of [[-1, 14], [1, 14], [2, 20], [0, 20], [-1.5, 15], [1.5, 15], [9, 0]]) { const x = c.x + Math.cos(c.a + k * CUA) * r, y = c.y + Math.sin(c.a + k * CUA) * r; if (k === 9 || !solido(x, y)) { J.x = x; J.y = y; break; } } J.a = c.a; c.drv = null; J.c = null; J.sale = c.fuego || c.ruina ? 0 : 26; J.saleDe = c; J.usaTurbo = false; suena('puerta', J.x, J.y); emite('baja'); }
  function sube(c) {
    if (c.drv) { const pol = c.drv === 'poli', p = pedNuevo(pol ? 'poli' : 'huye', pol ? 6 : 3 + rnd(3), c.x + Math.cos(c.a - CUA) * 15, c.y + Math.sin(c.a - CUA) * 15); p.hp = pol ? 40 : 20; p.t = 400; if (solido(p.x, p.y)) { p.x = J.x; p.y = J.y; } crimen(pol ? 30 : 3); }
    J.c = c; c.drv = 'yo'; c.rev = 0; J.x = c.x; J.y = c.y; suena('puerta', c.x, c.y); emite('sube'); G.zona = AUTOS[c.tipo].n; G.zonaT = 130; if (c.tipo === 1 && !G.activa) aviso('Taxi: toca Turbo para buscar pasaje');
  }
  // robo de coches: caminar a la puerta, abrir, sacar a quien va y subirse
  const PTA = 10.6; function puertaDe(c) { return [c.x + Math.cos(c.a - CUA) * PTA + Math.cos(c.a) * 1.6, c.y + Math.sin(c.a - CUA) * PTA + Math.sin(c.a) * 1.6]; }
  function aborda(c) { const [x, y] = puertaDe(c); if (solido(x, y) || abs(vel(c)) > 2.4) return sube(c); J.acc = { f: 'ir', c, t: 0, p: null }; J.turbo = Math.max(J.turbo, .2); }
  function abordando(I) {
    const A = J.acc, c = A.c, [x, y] = puertaDe(c); J.corre = 0; A.t++; if (c.ruina || c.fuera || c.fuego || (A.f === 'ir' && I.subir && A.t > 12)) { if (A.p) { A.p.est = 'huye'; A.p.t = 300; } J.acc = null; return; }
    if (A.f !== 'ir') { c.vx *= .6; c.vy *= .6; J.x = x; J.y = y; J.a = c.a + CUA; } else { c.vx *= .9; c.vy *= .9; if (c.drv === 'traf') c.espera = 1; const d = hyp(x - J.x, y - J.y), v = Math.min(d, .95); if (d > .4) { const a = Math.atan2(y - J.y, x - J.x); J.x += Math.cos(a) * v; J.y += Math.sin(a) * v; J.a += dif(a, J.a) * .3; J.ani += v; J.corre = v; } if (d < 1.2 || A.t > 85) { A.f = 'abre'; A.t = 0; J.x = x; J.y = y; c.oc = c.drv; suena('puerta', x, y); if (c.drv) { const pol = c.drv === 'poli', p = pedNuevo('sacado', pol ? 6 : 3 + rnd(3), c.x, c.y); p.hp = pol ? 40 : 20; p.de = c.id; p.sig = pol ? 'poli' : 'huye'; p.arma = 0; p.mis = c.drv === 'huye'; A.p = p; c.drv = null; crimen(pol ? 30 : 3); } } return; }
    if (A.f === 'abre' && A.t > 17) { A.f = A.p ? 'saca' : 'entra'; A.t = 0; if (A.p) suena('grito', x, y); }
    else if (A.f === 'saca') { const p = A.p, k = Math.min(1, A.t / 40); p.x = c.x + (x + Math.cos(c.a - CUA) * 6 - Math.cos(c.a) * 7 - c.x) * k; p.y = c.y + (y + Math.sin(c.a - CUA) * 6 - Math.sin(c.a) * 7 - c.y) * k; p.a = c.a - CUA * k; if (A.t === 26) suena('golpe', x, y); if (A.t > 42) { p.est = 'tirado'; p.t = 190; p.kv = [Math.cos(c.a - CUA) * .13, Math.sin(c.a - CUA) * .13]; if (solido(p.x, p.y)) { p.x = x; p.y = y; } A.p = null; A.f = 'entra'; A.t = 0; } }
    else if (A.f === 'entra' && A.t > 32) { J.acc = null; sube(c); }
  }
  function autoCerca() { if (G.den || J.acc) return null; let b = null, bq = 44; for (const c of car) if (!c.ruina && !c.fuego) { let q = distJ(c); if (c === G.mcar) q -= 12; if (q < bq) { bq = q; b = c; } } return b; }
  const hostil = p => p.est === 'foe' || p.est === 'poli';
  const recta = (x0, y0, x1, y1) => { const n = Math.ceil(hyp(x1 - x0, y1 - y0) / 7); for (let i = 1; i < n; i++) if (solB(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; };
  function dispara(x, y, a, due, dano) { G.bal.push({ x: x + Math.cos(a) * 7, y: y + Math.sin(a) * 7, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, due, dano, t: 32 }); suena('tiro', x, y); emite('fogonazo', x + Math.cos(a) * 8, y + Math.sin(a) * 8); }
  function ataca(aim) {
    const p = G.pj[G.quien]; let b = null, bq = 1e9; const R = p.arma ? 170 : 36; for (const e of ped) if (hostil(e)) { const d = hyp(e.x - J.x, e.y - J.y); if (d > R) continue; const da = abs(dif(Math.atan2(e.y - J.y, e.x - J.x), aim)); if (da > 1 && d > 60) continue; let q = d + da * 90; if (p.arma && !recta(J.x, J.y, e.x, e.y)) q += 200; if (q < bq) { bq = q; b = e; } }
    J.a = b ? Math.atan2(b.y - J.y, b.x - J.x) : aim;
    if (p.arma) { if (p.balas <= 0) { p.arma = 0; aviso('Sin balas'); return; } p.balas--; dispara(J.x, J.y, J.a + (p.metra ? (Math.random() - .5) * .16 : 0), 0, p.metra ? 13 : 19); J.rec = p.metra ? 7 : 16; J.tiro = 26; if (!G.activa) crimen(2); for (const e of ped) if (e.est === 'calle' && distJ(e) < 140) { e.est = 'huye'; e.t = 260; } }
    else { J.rec = 17; J.golpe = 14; J.mano = !J.mano; const hx = J.x + Math.cos(J.a) * 11, hy = J.y + Math.sin(J.a) * 11; let h = false; for (const e of ped) if (e.est !== 'ko' && abs(e.x - hx) < 12 && abs(e.y - hy) < 12) { e.hp -= G.quien === 2 ? 24 : 14; e.dx = Math.cos(J.a) * .75; e.dy = Math.sin(J.a) * .75; if (rnd(2)) emite('sangre', e.x, e.y, { a: J.a, id: e.id, n: .3, puno: 1 }); emite('golpea', e.x, e.y, { id: e.id, a: J.a }); e.rec = Math.max(e.rec, 24); h = true; if (e.hp <= 0) ko(e, 1); else if (e.est === 'calle') { e.est = 'huye'; e.t = 300; crimen(3); } break; } suena(h ? 'golpe' : 'aire', J.x, J.y); }
  }
  function mueveJ(I) {
    const p = G.pj[G.quien]; if (J.rec > 0) J.rec--; if (J.inv > 0) J.inv--; if (J.golpe > 0) J.golpe--; if (J.tiro > 0) J.tiro--; J.sinDano = (J.sinDano || 0) + 1; if (G.t % 24 === 0 && J.sinDano > 240 && p.hp < p.mhp * .6 && p.hp > 0) p.hp++;
    J.z += J.vz; J.vz -= .046; if (J.z <= 0) { J.z = 0; J.vz = 0; }
    if (J.sale > 0) { J.sale--; J.corre = 0; return; } if (J.acc && !J.c) { abordando(I); return; }
    if (I.subir) { if (J.c) { if (abs(vel(J.c)) < 1.7) baja(); else aviso('Frena para bajar'); } else if (!J.acc && !(J.sale > 0)) { const c = autoCerca(); if (c) { aborda(c); return; } } else if (!J.acc) return; }
    if (J.c) {
      const c = J.c; J.lento = abs(vel(c)) < .45 ? (J.lento || 0) + 1 : 0; J.usaTurbo = !!I.turbo && c.tipo !== 1 && J.turbo > 0; if (J.usaTurbo) { J.turbo = Math.max(0, J.turbo - (G.quien === 0 ? .006 : .013)); if (G.t % 3 === 0) emite('fuego', c.x - Math.cos(c.a) * 14, c.y - Math.sin(c.a) * 14); } else if (!I.turbo) J.turbo = Math.min(1, J.turbo + (G.quien === 0 ? .002 : .001));
      const v = vel(c); let gas = lim(I.gas || 0, 0, 1), fr = 0; if (I.freno) { if (v > .15) { fr = 1; gas = 0; } else gas = -1; } if (J.usaTurbo) gas = 1; fisica(c, gas, lim(I.vol || 0, -1, 1), fr || I.mano); arbolAuto(c); J.x = c.x; J.y = c.y; J.a = c.a; return;
    }
    if (I.salto && J.z === 0) { J.vz = .62; suena('salto', J.x, J.y); } if (I.arma) { if (p.balas > 0) { p.arma = p.arma ? 0 : 1; suena('clic'); } else aviso('No tienes armas'); }
    if (I.atk && J.rec <= 0) ataca(I.mira ?? J.a);
    const m = Math.min(1, hyp(I.mx || 0, I.my || 0)); if (m > .12) {
      const a = Math.atan2(I.my, I.mx); let v = m > .85 ? .84 : m > .55 ? .46 : .25; if (J.golpe > 0) v *= .5; if (J.golpe <= 0 && J.tiro <= 0) J.a += dif(a, J.a) * .3; const x = J.x + Math.cos(a) * v, y = J.y + Math.sin(a) * v, s = 4;
      { const d = G.den || (opc.pl && opc.pl.enEdif(x + Math.cos(a) * 6, y + Math.sin(a) * 6)), s2 = d ? 2 : s, l = d ? 1.6 : 3; if (!solP(x + Math.sign(x - J.x) * s2, J.y + l) && !solP(x + Math.sign(x - J.x) * s2, J.y - l)) J.x = x; if (!solP(J.x + l, y + Math.sign(y - J.y) * s2) && !solP(J.x - l, y + Math.sign(y - J.y) * s2)) J.y = y; if (d && d.puerta) { const p = d.puerta, u = (J.x - p.x) * p.r[0] + (J.y - p.z) * p.r[1], w = (J.x - p.x) * p.f[0] + (J.y - p.z) * p.f[1], av = Math.abs(Math.cos(a) * p.f[0] + Math.sin(a) * p.f[1]); if (abs(u) < 9 && w > -9 && w < 6 && av > .6) { const k = -Math.sign(u) * Math.min(abs(u), .4); J.x += p.r[0] * k; J.y += p.r[1] * k; } } } J.ani += v; J.corre = v; if (!G.den) for (const t of arbolesCerca(J.x, J.y)) { const d = hyp(J.x - t[1], J.y - t[2]); if (d < 5 && d > 0) { J.x = t[1] + (J.x - t[1]) / d * 5; J.y = t[2] + (J.y - t[2]) / d * 5; } }
    } else J.corre = 0;
  }
  const reja = new Map(); for (const t of D.arboles) if (t[0] !== 'mata') { const k = (t[1] >> 6) + ',' + (t[2] >> 6); (reja.get(k) || reja.set(k, []).get(k)).push(t); }
  function arbolesCerca(x, y) { const o = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = reja.get(((x >> 6) + i) + ',' + ((y >> 6) + j)); if (l) o.push(...l); } return o; }
  function arbolAuto(c) { const cs = Math.cos(c.a), sn = Math.sin(c.a), R = AUTOS[c.tipo].lar + 3; for (const t of arbolesCerca(c.x, c.y)) { const dx = t[1] - c.x, dy = t[2] - c.y, f = dx * cs + dy * sn, l = -dx * sn + dy * cs; if (abs(f) < R && abs(l) < 8) { const v = hyp(c.vx, c.vy), s = f > 0 ? 1 : -1, e = R - abs(f), x = c.x - cs * s * e, y = c.y - sn * s * e; if (abs(l) > 6) { c.x += sn * Math.sign(l) * .8; c.y -= cs * Math.sign(l) * .8; continue; } if (cabe(x, y, c.a, AUTOS[c.tipo].lar)) { c.x = x; c.y = y; } if (v > .8) { emite('abolla', t[1], t[2], { id: c.id, v }); suena('choque', c.x, c.y, v); danar(c, v * 2); emite('hojas', t[1], t[2]); emite('sacude', 0, 0, v * .7); } c.vx *= -.3; c.vy *= -.3; } } }
  // ---------- gente ----------
  function pedNuevo(est, sty, x, y) { const p = { est, sty, x, y, a: rnd(4) * CUA, hp: 20, t: 0, ani: 0, rec: 0, dirt: 0, dx: 0, dy: 0, arma: 0, mis: false, jefe: false, golpe: 0, tiro: 0, id: ++pedNuevo.n }; ped.push(p); return p; } pedNuevo.n = 0; const solAfuera = solido;
  function camina(p, a, v) { const solido = p.est === 'foe' || p.est === 'poli' ? solP : solAfuera; const x = p.x + Math.cos(a) * v, y = p.y + Math.sin(a) * v; let r = 0; if (!solido(x + (abs(x - p.x) > .05 ? Math.sign(x - p.x) * 5 : 0), p.y)) p.x = x; else r |= 1; if (!solido(p.x, y + (abs(y - p.y) > .05 ? Math.sign(y - p.y) * 5 : 0))) p.y = y; else r |= 2; p.ani += v; return r; }
  function gente() {
    for (const p of ped) {
      if (p.dx || p.dy) { if (!solido(p.x + p.dx, p.y + p.dy)) { p.x += p.dx; p.y += p.dy; } p.dx *= .87; p.dy *= .87; if (abs(p.dx) + abs(p.dy) < .15) p.dx = p.dy = 0; } if (p.golpe > 0) p.golpe--; if (p.tiro > 0) p.tiro--;
      const dj = distJ(p); if (p.est === 'sacado') { if (!J.acc || J.acc.p !== p) { p.est = 'tirado'; p.t = 190; p.kv = [0, 0]; } continue; } if (p.est === 'tirado') { if (--p.t <= 0) { p.est = p.sig || 'huye'; p.t = 420; p.rec = 0; p.dirt = 40; if (p.est === 'poli') p.arma = G.estr >= 2 ? 1 : 0; } continue; } if (p.est === 'ko') { if (--p.t <= 0) p.fuera = true; continue; } if (!p.mis && dj > 560) { p.fuera = true; continue; }
      for (const c of car) if (!c.ruina) { const dx = p.x - c.x, dy = p.y - c.y; if (abs(dx) > 17 || abs(dy) > 17) continue; const cs = Math.cos(c.a), sn = Math.sin(c.a), f = dx * cs + dy * sn, l = -dx * sn + dy * cs; if (abs(f) < 16 && abs(l) < 9) { const v = hyp(c.vx, c.vy); if (v > .9) { p.dx = c.vx; p.dy = c.vy; let d = v * 32; if (p.jefe) d /= 4; p.hp -= d; if (v > 1.4) emite('sangre', p.x, p.y, { a: Math.atan2(c.vy, c.vx), id: p.id, n: 1 }); emite('golpazo', p.x, p.y, v); if (p.hp <= 0) ko(p, c === J.c); else p.rec = 40; } else { const s = l >= 0 ? 1 : -1, x = p.x - sn * s, y = p.y + cs * s; if (!solido(x, y)) { p.x = x; p.y = y; } } } }
      if (p.est === 'ko') continue; if (p.rec > 0) p.rec--;
      if (p.est === 'calle' || p.est === 'huye') {
        if (p.est === 'huye') { if (--p.t <= 0) p.est = 'calle'; if (G.t % 32 === 0 && dj < 120) p.a = Math.atan2(p.y - J.y, p.x - J.x); }
        else if (G.t % 12 === p.id % 12) { const d = Math.round(p.a / CUA) & 3; if ((cel(p.x + DX[d] * 13, p.y + DY[d] * 13) & 4) && !(cel(p.x, p.y) & 4) && rnd(7)) p.a = (d + (rnd(2) ? 1 : 3)) * CUA; }
        if (camina(p, p.a, p.est === 'huye' ? .62 : .17)) p.a = ((Math.round(p.a / CUA) & 3) + rnd(3) + 1) * CUA; if (J.c && p.est === 'calle' && dj < 64 && abs(vel(J.c)) > 1.4) { p.est = 'huye'; p.t = 120; p.a = Math.atan2(p.y - J.y, p.x - J.x); suena('grito', p.x, p.y); } continue;
      }
      if (p.est === 'poli' && !G.estr && !p.mis) { p.est = 'calle'; continue; } if (dj > 520) continue;
      let tx = J.x, ty = J.y; if (opc.pl) { const ep = opc.pl.dentro(p.x, p.y); if (ep !== G.den) { const e = ep || G.den, q = e.puerta, w = (p.x - q.x) * q.f[0] + (p.y - q.z) * q.f[1], u = (p.x - q.x) * q.r[0] + (p.y - q.z) * q.r[1], s = ep ? -1 : 1, lis = abs(u) < 3 && abs(w) < 13; tx = q.x + q.f[0] * (lis ? 9 * s : -9 * s); ty = q.z + q.f[1] * (lis ? 9 * s : -9 * s); } }
      const a = Math.atan2(ty - p.y, tx - p.x), ver = recta(p.x, p.y, J.x, J.y), dd = hyp(J.x - p.x, J.y - p.y), lejos = p.arma ? (ver ? 70 : 20) : (J.c ? 16 : 12); if (p.dirt > 0) p.dirt--; if (p.rec > 0) continue;
      if (dd > lejos && dd < 400) { let g = a; if (p.t > 0) { p.t--; g = p.a; } p.a = g; p.anda = 1; const r = camina(p, g, p.jefe ? .66 : p.arma ? .52 : .64); if (r && p.t <= 0) { p.t = 24 + rnd(20); p.a = (r === 1 ? (J.y > p.y ? 1 : 3) : (J.x > p.x ? 0 : 2)) * CUA + (rnd(4) ? 0 : Math.PI); } } else { p.a = a; p.anda = 0; }
      if (p.arma && ver && dd < 130 && p.dirt <= 0) { p.a = a; dispara(p.x, p.y, a + (Math.random() - .5) * .34, 1, p.jefe ? 8 : p.est === 'poli' ? 4 : 5); p.dirt = (p.jefe ? 34 : p.est === 'poli' ? 90 : 74) + rnd(44); p.tiro = 20; }
      else if (!p.arma && dd < 18 && p.dirt <= 0) { if (p.est === 'poli') { J.arr += 22; p.dirt = 20; if (J.arr > 80) J.arr = 999; } else if (!J.c) { herir(7); p.dirt = 40; p.golpe = 14; } else p.dirt = 30; }
      else if (p.est === 'poli' && dd < 20 && (!J.c || abs(vel(J.c)) < .25) && G.estr < 4) { J.arr += 2; if (J.arr > 150) J.arr = 999; }
    }
    if (J.arr > 0 && J.arr < 999) J.arr--;
  }
  function balas() {
    for (const b of G.bal) {
      b.x += b.vx; b.y += b.vy; if (--b.t <= 0 || solB(b.x, b.y)) { if (b.t > 0) { emite('chispas', b.x, b.y, 2); emite('hoyo', b.x, b.y, [b.vx, b.vy]); } b.fuera = true; continue; }
      if (!b.due) { for (const p of ped) if (p.est !== 'ko' && abs(p.x - b.x) < 8 && abs(p.y - b.y) < 8) { p.hp -= b.dano; p.dx = b.vx / 30; p.dy = b.vy / 30; p.bala = 1; emite('sangre', b.x, b.y, { a: Math.atan2(b.vy, b.vx), id: p.id, n: p.hp <= 0 ? 1.6 : 1 }); p.rec = Math.max(p.rec, p.jefe ? 3 : 9); if (p.hp <= 0) ko(p, 1); else if (p.est === 'calle') { p.est = 'huye'; p.t = 300; } b.fuera = true; break; }
        if (!b.fuera) for (const c of car) if (c !== J.c && !c.ruina && abs(c.x - b.x) < 11 && abs(c.y - b.y) < 11) { danar(c, c.drv === 'huye' ? 6 : 9); emite('balazo', b.x, b.y, { id: c.id }); if (c.drv === 'poli') crimen(3); emite('chispas', b.x, b.y, 3); b.fuera = true; break; } }
      else { const R = J.c ? 12 : 6; if (abs(J.x - b.x) < R && abs(J.y - b.y) < R) { if (J.c) { danar(J.c, b.dano * .7); if (!rnd(3)) herir(2); emite('chispas', b.x, b.y, 3); } else { herir(b.dano); emite('sangre', b.x, b.y, { a: Math.atan2(b.vy, b.vx), id: -1, n: .8 }); } b.fuera = true; } }
    }
  }
  const TP = [0, 0, 0, 3, 3, 1, 1, 5, 5, 6, 6, 4, 0, 9, 8, 2], PL = [7, 8, 10, 12, 8, 10];
  function puebla() {
    let nt = 0; for (const c of car) { const d = distJ(c); if (!c.mis && c !== J.c && d > (c.drv === 'poli' ? 900 : 640) && !visible(c.x, c.y)) c.fuera = true; else if (c.drv === 'traf' || !c.drv) nt++; }
    if ((G.t & 7) === 0 && nt < (G.estr > 2 ? 5 : 9)) for (let z = 0; z < 6; z++) { const ci = lim(Math.floor((J.x - 96) / 310) + rnd(4) - 1, 0, 7), cj = lim(Math.floor((J.y - 96) / 310) + rnd(4) - 1, 0, 7), n = cj * 8 + ci, d = rnd(4); if (!hay(n, d)) continue; let [x, y] = carril(n, d, 0); const t = rnd(largo(n, n + DN[d]) - 90); x += DX[d] * t; y += DY[d] * t; if (abs(x - J.x) + abs(y - J.y) > 600 || visible(x, y)) continue; if (car.length > 12) break; if (car.some(c => abs(c.x - x) + abs(c.y - y) < 60)) continue; const tp = TP[rnd(16)], c = autoNuevo(tp, x, y, d * CUA, tp === 1 ? 9 : tp === 2 ? 11 : tp === 9 ? (rnd(2) ? 11 : 10) : PL[rnd(6)], 'traf'); if (c) { c.nodo = n + DN[d]; c.d = d; c.vx = DX[d]; c.vy = DY[d]; } break; }
    if ((G.t & 3) === 3 && ped.length < (G.activa ? 12 : 16)) for (let z = 0; z < 6; z++) { const a = Math.random() * PI2, r = 140 + rnd(320), x = J.x + Math.cos(a) * r, y = J.y + Math.sin(a) * r; if (x > 0 && y > 0 && x < 2560 && y < 2560 && (cel(x, y) & 8) && !visible(x, y)) { pedNuevo('calle', 3 + rnd(3), (x & ~15) + 8, (y & ~15) + 8); break; } }
  }
  // ---------- interfaz que detiene el juego ----------
  function* dorm(n) { while (n--) yield; }
  function* charla(q, t) { G.ui = { k: 'charla', q, t }; yield; while (!inp.ok && !G.salta) { if (inp.saltar) G.salta = true; yield; } G.ui = null; inp.ok = false; }
  function* escena(n, t) { G.ui = { k: 'escena', n, t }; yield; while (!inp.ok && !G.salta) { if (inp.saltar) G.salta = true; yield; } G.ui = null; inp.ok = false; }
  function* menu(ops, tit) { G.ui = { k: 'menu', ops, tit }; inp.elige = null; yield; while (inp.elige == null) yield; const r = inp.elige; inp.elige = null; G.ui = null; return r; }
  function* cartel(a, b, col, n) { G.ui = { k: 'cartel', a, b, col }; yield* dorm(n); G.ui = null; }
  function* fundido(n) { G.ui = { k: 'negro' }; yield* dorm(n); G.ui = null; }
  const LV = [0, .049, .052, .074], VT = [0, .42, .34, .36];
  function* caja(niv) { let faltan = 2 + niv, a = 0, dir = 1, z = 2 + Math.random() * 3, f = 0; const u = G.ui = { k: 'caja', a, z, faltan }; inp.ok = false; yield; while (faltan) { a = (a + dir * LV[niv] + PI2) % PI2; const d = dif(a, z); if (f++ % 7 === 0 && abs(d) < .85) suena('tono', J.x, J.y, 1 - abs(d)); Object.assign(u, { a, z, faltan }); if (inp.ok) { inp.ok = false; if (abs(d) < VT[niv]) { faltan--; suena('ok'); dir = -dir; z = (z + 1.7 + Math.random() * 2.8) % PI2; } else { suena('no'); if (faltan < 2 + niv) faltan++; } Object.assign(u, { a, z, faltan }); } yield; } G.ui = null; emite('jingle', 0, 0, 0); }
  // ---------- misiones ----------
  let ck = null, pc = 0;
  function limpia(todo) { for (const c of car) if ((c !== J.c || todo) && (c.mis || todo)) c.fuera = true; for (const p of ped) if (p.mis || todo || p.est === 'poli') p.fuera = true; G.cos = G.cos.filter(c => c.t === 'mascara' || (!c.mis && !todo)); G.bal.length = 0; G.mcar = G.blanco = null; G.gon = false; G.reloj = 0; if (todo) J.c = null; J.arr = 0; barre(); }
  function barre() { for (const l of [car, ped, G.bal]) for (let i = l.length; i--;) if (l[i].fuera) l.splice(i, 1); }
  function punto(n) { ck = { pc: n, x: J.x, y: J.y, q: G.quien, reloj: G.reloj, car: J.c ? [J.c.tipo, J.c.pal, J.c.a] : null, p: G.pj.map(p => ({ ...p })) }; }
  function guarda() { try { opc.guarda?.({ v: 1, mis: G.mis, fin: G.fin, dinero: G.dinero, masc: G.masc, radio: G.radio, pj: G.pj.map(p => [p.balas, p.metra]) }); } catch {} }
  const opc = {};
  function cercaLibre(x, y, r) { for (let k = 0; k < 80; k++) { const a = x + (rnd(r * 2 + 1) - r) * 16 + rnd(9) - 4, b = y + (rnd(r * 2 + 1) - r) * 16 + rnd(9) - 4; if ([[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]].every(([i, j]) => !solido(a + i, b + j)) && abs(a - J.x) + abs(b - J.y) > 50 && recta(x, y, a, b)) return [a, b]; } return [x, y]; }
  function lugarJunto(x, y) { for (let r = 22; r < 60; r += 6) for (let a = 0; a < 6.2; a += .78) { const p = x + Math.cos(a) * r, q = y + Math.sin(a) * r; if (!solido(p, q) && !solido(p + 6, q + 6) && !solido(p - 6, q - 6)) return [p, q]; } return [x, y]; }
  function* cambia(q, x, y) { emite('cambio'); yield* fundido(26); if (J.c) J.c.drv = null; pon(q, x, y); for (const c of car) if (!c.mis && c.drv === 'poli') c.fuera = true; barre(); G.pj[q].hp = G.pj[q].mhp; emite('camara'); yield* cartel(NOMBRES[q], '', ['#ffa040', '#60d068', '#ff60a0'][q], 60); }
  class Falla extends Error {}
  const falla = r => { throw new Falla(r); };
  const quita = (x, y, r) => { for (const c of car) if (c !== J.c && abs(c.x - x) + abs(c.y - y) < r) c.fuera = true; barre(); };
  function* mision() {
    const M = D.mis[G.mis]; G.salta = false; if (J.c) baja(); G.activa = true; pc = 0; limpia(false); G.taxi = 0; ponCalor(0); yield* cartel(M.n, 'MISIÓN ' + (G.mis + 1), '#ffd048', 120); G.pj[G.quien].hp = G.pj[G.quien].mhp; punto(0);
    for (;;) {
      try { yield* corre(M); G.activa = false; objetivo(''); limpia(false); ponCalor(0); if (G.fin && G.mis >= D.mis.length) return; G.mis++; emite('jingle', 0, 0, 0); yield* cartel('¡MISIÓN CUMPLIDA!', '', '#ffd048', 170); G.hora = 0; guarda(); aviso('Partida guardada'); const s = D.mis[G.mis]; if (s) objetivo(s.pj === G.quien ? 'Sigue la ruta a la siguiente misión.' : `Te toca con ${NOMBRES[s.pj]}. Toca el botón de personaje para cambiar.`); return; }
      catch (e) {
        if (!(e instanceof Falla)) throw e; G.fallos++; emite('jingle', 0, 0, 1); yield* cartel('MISIÓN FALLIDA', e.message, '#ff5048', 140); const s = yield* menu(['Reintentar desde el último punto', 'Salir de la misión']); yield* fundido(20); G.salta = false; limpia(true); ponCalor(0);
        if (s) { G.activa = false; objetivo(''); G.pj[G.quien].hp = G.pj[G.quien].mhp; pon(M.pj, M.p[0] - 40, M.p[1]); if (solido(J.x, J.y)) J.x = M.p[0]; G.hora = 0; emite('camara'); return; }
        G.pj.forEach((p, i) => { Object.assign(p, ck.p[i]); p.hp = p.mhp; if (p.balas) p.balas = Math.max(40, p.balas); }); pon(ck.q, ck.x, ck.y); pc = ck.pc; G.reloj = ck.reloj; if (ck.car) { const c = autoNuevo(ck.car[0], ck.x, ck.y, ck.car[2], ck.car[1], 'yo'); c.mis = true; J.c = c; G.mcar = c; emite('sube'); } emite('camara');
      }
    }
  }
  const cerca = (p, r) => abs(J.x - p[0]) < r && abs(J.y - p[1]) < r;
  function* corre(M) {
    while (pc < M.pasos.length) {
      const s = M.pasos[pc], a = s.a || 0, d = s.d || 0; if (s.op !== 'DI' && s.op !== 'ESC') { G.salta = false; G.gon = false; }
      switch (s.op) {
        case 'DI': yield* charla(a, s.t); break; case 'ESC': yield* escena(a, s.t); break;
        case 'IR': objetivo(s.t); for (;;) { meta(s.p[0], s.p[1], Math.max(d, 26)); if (cerca(s.p, d)) { if (!a || J.c) break; if (G.t % 128 === 0) aviso('Necesitas un auto'); } yield; } suena('ok'); break;
        case 'CARRO': { const p = s.p || [J.x, J.y]; if (!s.p && J.c) { J.c.hp = AUTOS[J.c.tipo].hp; J.c.fuego = 0; G.mcar = J.c; break; } quita(p[0], p[1], 44); if (G.mcar && G.mcar !== J.c) G.mcar.mis = false; G.mcar = autoNuevo(a, p[0], p[1], (d & 255) / 256 * PI2, d >> 8, null); G.mcar.mis = true; break; }
        case 'SUBE': objetivo(s.t); for (;;) { const c = G.mcar; if (!c || c.fuera || c.ruina) falla('Perdiste el vehículo'); meta(c.x, c.y, 26); if (J.c === c) break; yield; } break;
        case 'LLEVA': objetivo(s.t); for (;;) { const c = G.mcar; if (!c || c.fuera || c.ruina) falla('El vehículo quedó destruido'); if (J.c !== c) { meta(c.x, c.y, 26); if (G.t % 200 === 0) aviso('¡Vuelve al vehículo!'); } else { meta(s.p[0], s.p[1], Math.max(26, d)); if (cerca(s.p, d)) break; } yield; } suena('ok'); for (let i = 0; i < 60 && J.c && abs(vel(J.c)) > .15; i++) { G.frena = 1; yield; } G.frena = 0; break;
        case 'ENEM': { const n = a & 15, ar = a >> 4, p = s.p || G.bl; for (let k = 0; k < n; k++) { const [x, y] = cercaLibre(p[0], p[1], d), e = pedNuevo('foe', 7, x, y); e.mis = true; e.arma = ar; e.hp = ar ? 38 : 44; e.dirt = 50 + rnd(60); } break; }
        case 'JEFE': { const [x, y] = cercaLibre(G.bl[0], G.bl[1], 3), e = pedNuevo('foe', 14, x, y); Object.assign(e, { mis: true, jefe: true, arma: 1, hp: d, mhp: d, dirt: 60 }); break; }
        case 'MATA': objetivo(s.t); for (;;) { const v = ped.filter(p => p.mis && p.est === 'foe'); if (!v.length) break; const e = v.reduce((q, p) => distJ(p) < distJ(q) ? p : q); if (!G.gon || G.t % 60 === 0) ruta(rG, e.x, e.y); G.gon = true; G.gx = e.x; G.gy = e.y; G.gr = 0; yield; } yield* dorm(25); suena('ok'); break;
        case 'COSA': tira(a === 5 ? 'maletin' : 'carpeta', s.p[0], s.p[1], true); break;
        case 'JUNTA': objetivo(s.t); for (;;) { const v = G.cos.filter(c => c.mis); if (!v.length) break; const e = v.reduce((q, p) => distJ(p) < distJ(q) ? p : q); meta(e.x, e.y, 0); yield; } break;
        case 'RELOJ': G.reloj = (s.b || 0) * 60 * 1.15; break; case 'CALOR': ponCalor(a ? UMB[a] + 6 : 0); break;
        case 'PIERDE': objetivo(s.t); while (G.estr) { const p = D.pint.reduce((q, r) => abs(r[0] - J.x) + abs(r[1] - J.y) < abs(q[0] - J.x) + abs(q[1] - J.y) ? r : q); meta(p[0], p[1], 26); yield; } break;
        case 'PERSIGUE': { objetivo(s.t); let [x, y] = s.p; if (abs(x - J.x) + abs(y - J.y) < 240) { let b = 1e9, bn = 0; for (let n = 0; n < 64; n++) { const q = abs(nx(n) - J.x) + abs(ny(n) - J.y); if (q > 240 && q < b) { b = q; bn = n; } } x = nx(bn); y = ny(bn); } quita(x, y, 50); const c = G.blanco = autoNuevo(a & 15, x, y, 0, a >> 4, 'huye'); c.mis = true; c.hp = c.mhp = d; enCalle(c); c.a = c.d * CUA;
          for (;;) { if (!G.gon || G.t % 30 === 0) ruta(rG, c.x, c.y); G.gon = true; G.gx = c.x; G.gy = c.y; G.gr = 0; if (c.hp <= 0 && abs(vel(c)) < .2) break; yield; } G.bl = [c.x, c.y]; c.drv = null; c.hp = 20; emite('boom', c.x, c.y); suena('boom', c.x, c.y); for (let i = 0; i < 40; i++) { G.frena = 1; yield; } G.frena = 0; G.blanco = null; break; }
        case 'CAJA': objetivo(''); yield* caja(a); break;
        case 'CAMBIA': { let p = s.p; if (!p) { p = lugarJunto(G.bl[0], G.bl[1]); if (a === 0) { let c = car.filter(q => q.mis && !q.ruina && q.tipo !== 7).pop(); yield* cambia(0, p[0], p[1]); if (!c) { c = autoNuevo(0, p[0], p[1], 0, 7, null); c.mis = true; } c.hp = Math.max(c.hp, 120); c.fuego = 0; J.c = c; c.drv = 'yo'; J.x = c.x; J.y = c.y; J.a = c.a; emite('sube'); emite('camara'); break; } } yield* cambia(a, p[0], p[1]); break; }
        case 'PAGA': G.dinero += s.b; suena('moneda'); break; case 'ELIGE': G.elec = yield* menu(s.t.split('|'), '¿Qué hacen?'); break; case 'SI': if (G.elec === a) { pc = s.b; continue; } break;
        case 'PUNTO': punto(pc + 1); break; case 'MUS': G.musMis = a; break; case 'HORA': G.hora = a; break; case 'CURA': G.pj[G.quien].hp = G.pj[G.quien].mhp; break;
        case 'ARMA': { const p = G.pj[a]; p.balas = Math.max(p.balas, s.b); if (s.c) p.metra = 1; p.arma = 1; break; }
        case 'ALFINAL': G.fin = 1; G.activa = false; limpia(true); G.mis = D.mis.length; G.ui = { k: 'creditos' }; inp.ok = false; yield; while (!inp.ok) yield; G.ui = null; inp.ok = false; G.hora = 0; pon(0, L.taller[0], L.taller[1]); G.musMis = null; emite('camara'); guarda(); objetivo('Gracias por jugar. La ciudad es tuya: busca las máscaras y maneja taxis.'); return;
      }
      pc++;
    }
    G.musMis = null;
  }
  // ---------- mundo libre ----------
  const FR = ['¡A la casa, que ya hirvieron los frijoles!', 'Al centro. Y sin plática, joven.', '¡Siga a ese... no, es mi primo. Déjelo!', 'Rápido, que dejé la plancha prendida.', '¿Usted sí sabe manejar? Se le nota poco.', 'Si llega a tiempo, le presento a mi sobrina.'];
  function taxis() {
    const T = G; if (T.activa || !J.c || J.c.tipo !== 1) { if (T.taxi) { T.taxi = 0; T.gon = false; T.reloj = 0; if (!T.activa) aviso('Fin del servicio'); } return; }
    const busca = (a, b) => { let n = rnd(64); for (let k = 0; k < 64; k++, n = (n + 1) & 63) { const q = abs(nx(n) - J.x) + abs(ny(n) - J.y); if (q > a && q < b) break; } return n; };
    if (!T.taxi) { if (!inp.turboP) return; T.taxi = 1; const n = busca(200, 700); T.tx = nx(n) + (hay(n, 0) ? 60 : 0); T.ty = ny(n); objetivo('Recoge al pasajero.'); }
    meta(T.tx, T.ty, 30); if (cerca([T.tx, T.ty], 30) && abs(vel(J.c)) < .5) { if (T.taxi === 1) { T.taxi = 2; const n = busca(600, 1500); T.tx = nx(n); T.ty = ny(n); T.td = abs(T.tx - J.x) + abs(T.ty - J.y); T.reloj = (T.td / 80 + 18) * 60; suena('puerta', J.x, J.y); objetivo(FR[rnd(6)]); } else { const p = Math.round(T.td / 4 + T.reloj / 20); T.dinero += p; aviso('Te pagaron $' + p); suena('moneda'); T.taxi = 0; T.reloj = 0; T.gon = false; inp.turboP = true; } }
  }
  function recoge() {
    for (const c of G.cos) { const d = abs(c.x - J.x) + abs(c.y - J.y); if (!c.mis && c.t !== 'mascara' && ++c.n > 1800) { c.fuera = true; continue; } if (d >= (J.c ? 20 : 14) || (J.c && c.t === 'mascara')) continue; c.fuera = true; const p = G.pj[G.quien]; emite('brillo', c.x, c.y);
      if (c.t === 'dinero') { G.dinero += 20 + rnd(80); suena('moneda'); } else if (c.t === 'vida') { p.hp = Math.min(p.mhp, p.hp + 40); suena('ok'); } else if (c.t === 'balas') { p.balas = Math.min(250, p.balas + 24); suena('ok'); }
      else if (c.t === 'mascara') { G.masc |= 1 << c.v; const n = cuenta(); aviso(`Máscara de colección ${n}/${D.masc.length}`); G.dinero += 500; if (n === D.masc.length) { G.dinero += 10000; aviso('¡Todas las máscaras! +$10000'); } emite('jingle', 0, 0, 0); } else { suena('moneda'); aviso(c.t === 'carpeta' ? 'Carpeta' : '¡Lo tienes!'); } }
    G.cos = G.cos.filter(c => !c.fuera);
  }
  const cuenta = () => D.masc.reduce((n, _, i) => n + ((G.masc >> i) & 1), 0);
  function ponMascaras() { G.cos = G.cos.filter(c => c.t !== 'mascara'); D.masc.forEach(([x, y], v) => { if (!((G.masc >> v) & 1)) G.cos.push({ t: 'mascara', x, y, mis: false, n: 0, v }); }); }
  let esp = 0; function* servicios() {
    if (esp > 0) { esp--; return; }
    if (J.c && abs(vel(J.c)) < 1.9) for (const p of D.pint) if (cerca(p, 34) && (G.estr || J.c.hp < AUTOS[J.c.tipo].hp)) { if (!G.activa && G.dinero < 100) { aviso('Pintura: necesitas $100'); esp = 200; return; } yield* fundido(30); if (!G.activa) G.dinero -= 100; const c = J.c; c.hp = AUTOS[c.tipo].hp; c.fuego = 0; if (c.tipo !== 1 && c.tipo !== 2) c.pal = [7, 8, 10, 12][rnd(4)]; ponCalor(0); for (const o of car) if (o.drv === 'poli') o.fuera = true; barre(); c.vx = c.vy = 0; suena('ok'); aviso('Como nuevo. Nadie te vio.'); emite('sube'); esp = 400; return; }
    if (G.usar && inp.subir && !J.acc) { const e = G.usar.e, p = G.pj[G.quien], T = e.tipo, sin = n => { if (G.dinero >= n) { G.dinero -= n; suena('moneda'); return false; } suena('no'); aviso('No te alcanza'); return true; }; inp.subir = false; esp = 30;
      if (T === 'armeria') { const met = !p.metra && p.balas > 0, r = yield* menu([p.balas > 0 ? '60 balas: $200' : 'Pistola y 60 balas: $200', ...(met ? ['Metralleta: $2500'] : []), 'No, gracias'], e.nom); if (r === 0 && !sin(200)) { p.balas = Math.min(250, p.balas + 60); p.arma = 1; } else if (met && r === 1 && !sin(2500)) { p.metra = 1; p.balas = 250; p.arma = 1; } }
      else { const cu = { hospital: ['Curarte: $80', 80], farmacia: ['Botiquín: $50', 50], comida: ['Comer algo: $40', 40], cantina: ['Un trago y botana: $35', 35], tienda: ['Refresco y torta: $30', 30], casino: ['Apostar $200 al rojo', 200] }[T], ops = [], ac = []; if (cu) { ops.push(cu[0]); ac.push('c'); } if (p.arma && p.balas > 0 && !G.activa && ['tienda', 'farmacia', 'comida', 'cantina', 'ropa', 'barberia', 'banco', 'casino', 'hotel'].includes(T) && G.t > (e.robo || 0)) { ops.push('¡Esto es un asalto!'); ac.push('a'); } if (!ops.length) { aviso({ policia: '—Si no va a denunciar, circule.', banco: '—La fila es para allá.', taller: ['—Mijo, cuídate mucho y come algo.', '—¿Ya cenaron? Hay tamales en el refri.', '—Ese Montaño no conoce a La Gata.'][rnd(3)], bodega: '—Aquí nada más personal.' }[T] || '—Buenas. ¿Le ayudo en algo?'); return; } ops.push('No, gracias'); const r = ac[yield* menu(ops, e.nom)];
        if (r === 'c' && !sin(cu[1])) { if (T === 'casino') { if (rnd(100) < 47) { G.dinero += 400; aviso('¡Salió rojo! Ganaste $400'); emite('jingle', 0, 0, 0); } else aviso('Salió negro. Suerte para la otra.'); } else { p.hp = p.mhp; aviso('Como nuevo'); suena('ok'); } }
        if (r === 'a') { e.robo = G.t + 14400; const m = T === 'banco' ? 2500 + rnd(3500) : T === 'casino' ? 1800 + rnd(2200) : 180 + rnd(520); G.dinero += m; suena('moneda'); suena('grito', J.x, J.y); aviso('Te llevaste $' + m); ponCalor(UMB[T === 'banco' || T === 'casino' ? 3 : 2] + 4); G.susto = e.i; } } }
  }
  const zonade = (x, y) => { x >>= 4; y >>= 4; if (y > 140) return 'LOS MUELLES'; if (x > 141) return 'PLAYA BRAVA'; if (x > 65 && x < 82) return 'RÍO SECO'; if (x < 66) return y < 64 ? 'LA ESPERANZA' : y < 82 ? 'SAN CHARCO' : 'ZONA INDUSTRIAL'; if (y > 118) return 'EL PUERTO'; if (y < 42) return x < 102 ? 'CENTRO NUEVO' : 'LOMAS DORADAS'; return x > 121 ? 'MALECÓN' : 'CENTRO'; };
  let ultZ = ''; function mundo() {
    G.t++; G.den = opc.pl && !J.c ? opc.pl.dentro(J.x, J.y) : null; G.usar = null; if (G.den) for (const q of G.den.pers) if (!q.sienta && !q.libre && q.tipo !== 7 && abs(q.x - J.x) + abs(q.z - J.y) < 27) { G.usar = { e: G.den, q }; break; } if (!G.den) G.susto = null; mueveJ(G.frena ? { freno: J.c && vel(J.c) > .15 } : inp); if ((G.t & 31) === 0) ruta(rJ, J.x, J.y);
    for (const c of car) { if (c !== J.c) iaAuto(c); if (c.fuego > 0) { if ((G.t & 5) === 0) emite('humo', c.x, c.y, 1); if (--c.fuego <= 0) explota(c); } else if (!c.ruina && c.hp < AUTOS[c.tipo].hp / 3 && (G.t & 15) === 0) emite('humo', c.x, c.y, .7); }
    choques(); if (J.c) { J.x = J.c.x; J.y = J.c.y; } else for (const c of car) { const dx = J.x - c.x, dy = J.y - c.y; if (abs(dx) > 18 || abs(dy) > 18 || J.z > 4.2) continue; const cs = Math.cos(c.a), sn = Math.sin(c.a), f = dx * cs + dy * sn, l = -dx * sn + dy * cs; if (abs(f) < 17 && abs(l) < 10) { if (hyp(c.vx, c.vy) > 1.1 && J.inv <= 0 && c.drv) herir(14); const q = (l >= 0 ? 1 : -1) * 1.5, x = J.x - sn * q, y = J.y + cs * q; if (!solido(x, y) && !J.acc && !G.den) { J.x = x; J.y = y; } } }
    gente(); balas(); policia(); puebla(); recoge(); barre(); if (G.zonaT > 0) G.zonaT--; if ((G.t & 63) === 0) { const z = zonade(J.x, J.y); if (z !== ultZ) { ultZ = z; G.zona = z; G.zonaT = 160; } } if (G.msgT > 0) G.msgT--; if (G.objT > 0) G.objT--;
    if (G.reloj > 0 && --G.reloj <= 0) { G.reloj = 0; if (G.activa) return 'Se acabó el tiempo'; if (G.taxi) { G.taxi = 0; G.gon = false; aviso('El pasajero se fue enojado'); } }
    if (G.pj[G.quien].hp <= 0) return 'Te noquearon'; if (J.arr >= 999) { J.arr = 0; return 'Te atrapó la policía'; } return null;
  }
  // ---------- ciclo ----------
  let inp = {}, tarea = null, serv = null;
  function* derrota(preso) { if (J.c) baja(); J.ko = !preso; yield* cartel(preso ? '¡ARRESTADO!' : '¡NOQUEADO!', '', '#ff5048', 150); yield* fundido(24); J.ko = false; G.dinero -= Math.min(Math.floor(G.dinero / 10), 2000); limpia(true); ponCalor(0); const p = G.pj[G.quien]; p.hp = p.mhp; pon(G.quien, ...(preso ? L.policia : L.hospital)); emite('jingle', 0, 0, 1); emite('camara'); }
  function* intro() { G.salta = false; for (const s of D.intro) yield* escena(s.a, s.t); objetivo('Camina hasta la luz naranja: ahí empieza la primera misión.'); }
  function libre() {
    if (G.mis < D.mis.length && !G.taxi) { const m = D.mis[G.mis]; meta(m.p[0], m.p[1], 26); if (cerca(m.p, 16) && (!J.c || abs(vel(J.c)) < .4)) { if (G.estr) { if (G.t % 128 === 0) aviso('Primero pierde a la policía'); } else if (m.pj !== G.quien) { if (G.t % 128 === 0) aviso('Esta misión es de ' + NOMBRES[m.pj]); } else { tarea = mision(); return; } } } else if (!G.taxi) G.gon = false;
    if (inp.personaje) { if (G.estr) aviso('Ahora no: te busca la policía'); else { if (J.c) baja(); const p = G.pj[G.quien]; p.x = J.x; p.y = J.y; const q = (G.quien + 1) % 3; G.taxi = 0; G.gon = false; tarea = cambia(q, G.pj[q].x, G.pj[q].y); } } if (--G.horaT <= 0) { G.horaT = 7200; G.hora = (G.hora + 1) % 3; G.lluvia = rnd(10) < 3 ? 1 : 0; }
  }
  function paso(I) {
    inp = I; if (!G.ui) { const r = mundo(); if (r) { if (G.activa && tarea) { try { const s = tarea.throw(new Falla(r)); if (s.done) tarea = null; } catch (e) { throw e; } return; } tarea = derrota(r !== 'Te noquearon'); } else if (!serv) serv = servicios(); }
    if (serv) { if (serv.next().done) serv = null; else return; }
    if (tarea) { if (tarea.next().done) tarea = null; } if (!tarea && !G.ui && !G.activa) { taxis(); libre(); }
  }
  function abandona() { if (G.activa && tarea && !G.ui) { const s = tarea.throw(new Falla('La dejaste a medias')); if (s.done) tarea = null; } }
  G.pj[0].x = L.taller[0] - 56; G.pj[0].y = L.taller[1]; [G.pj[1].x, G.pj[1].y] = L.parque; G.pj[2].x = L.arena[0] - 30; G.pj[2].y = L.arena[1];
  function empieza(s) {
    if (s) { G.mis = s.mis; G.fin = s.fin; G.dinero = s.dinero; G.masc = s.masc; G.radio = s.radio || 0; s.pj.forEach(([b, m], i) => { G.pj[i].balas = b; G.pj[i].metra = m; if (b) G.pj[i].arma = 1; }); const m = D.mis[G.mis]; let q = 0, x = G.pj[0].x, y = G.pj[0].y; if (m) { q = m.pj; x = m.p[0] - 48; y = m.p[1]; if (solido(x, y)) { x = m.p[0]; y = m.p[1] + 16; } } pon(q, x, y); objetivo('Sigue la ruta a la siguiente misión.'); } else { pon(0, G.pj[0].x, G.pj[0].y); J.a = 0; tarea = intro(); }
    ponMascaras(); ruta(rJ, J.x, J.y); emite('camara');
  }
  return { G, D, paso, empieza, camino, guia: (x, y) => guia(rG, x, y), ruta, rG, vel, autoCerca, solido, cel, recta, abandona, guarda, opc, cuenta, nx, ny, debug: { ponCalor, autoNuevo, pon, sube, tarea: () => tarea } };
}
