// Jugar con alguien: el juego corre en un aparato y el otro recibe la imagen y manda los botones del jugador 2.
// Supabase solo sirve para que los dos se encuentren con el código; la imagen y los botones van directo entre los aparatos.
// La clave es la pública del proyecto «Retroteca», que no guarda ningún dato.
const SALA = {
  url: 'wss://fzsgltlnhzjmtzwdthgy.supabase.co/realtime/v1/websocket',
  clave: 'sb_publishable_HslVCZ3Xwe-hcS6cBW251w_hxbRQeUh',
  hielo: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }]
};
// Canal por código. Si el aparato se duerme o cambia de app, se vuelve a conectar solo.
function canal(codigo, alMensaje, alEstado = () => {}) {
  const tema = 'realtime:sala-' + codigo;
  let ws, ref = 0, unido = false, cerrado = false, fallos = 0, latido, otra, visto = 0;
  const manda = (topic, event, payload) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref), join_ref: '1' })); };
  function abre() {
    clearTimeout(otra); if (cerrado) return;
    let w; try { w = ws = new WebSocket(`${SALA.url}?apikey=${SALA.clave}&vsn=1.0.0`); } catch { return alEstado('error'); }
    visto = Date.now();
    w.onopen = () => manda(tema, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } });
    w.onmessage = e => {
      if (w !== ws) return;
      visto = Date.now();
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.topic !== tema) return;
      if (m.event === 'phx_reply' && !unido) {
        if (m.payload?.status === 'ok') { unido = true; fallos = 0; alEstado('unido'); } else w.close();
      } else if (m.event === 'broadcast') alMensaje(m.payload?.event, m.payload?.payload || {});
      else if (m.event === 'phx_error' || m.event === 'phx_close') w.close();
    };
    w.onclose = () => { if (w !== ws || cerrado) return; unido = false; if (++fallos >= 3) alEstado('error'); otra = setTimeout(abre, Math.min(8000, 700 * fallos)); };
  }
  latido = setInterval(() => {
    if (!ws || cerrado) return;
    if (ws.readyState < 2 && Date.now() - visto > 45000) { const w = ws; ws = null; unido = false; try { w.close(); } catch {} abre(); }
    else manda('phoenix', 'heartbeat', {});
  }, 15000);
  const vuelve = () => { if (!document.hidden && !cerrado && ws?.readyState > 1) abre(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', vuelve);
  abre();
  return {
    di: (event, payload = {}) => { if (unido) manda(tema, 'broadcast', { type: 'broadcast', event, payload }); },
    cierra() { cerrado = true; clearInterval(latido); clearTimeout(otra); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', vuelve); try { ws.close(); } catch {} }
  };
}
// Espera a tener las rutas de conexión para mandar todo en un solo mensaje.
const conRutas = pc => new Promise(ok => {
  const fin = () => ok(pc.localDescription.sdp);
  if (pc.iceGatheringState === 'complete') return fin();
  setTimeout(fin, 2000);
  pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && fin());
});

// ---------- El que pone el juego ----------
function salaAnfitrion({ pistas, info, boton, estado }) {
  let codigo, c, inv = null, abierta = false, prueba, intentos = 0;
  let antes = 0;
  const botones = m => { for (let i = 0; i < 12; i++) if ((m ^ antes) >> i & 1) boton(i, m >> i & 1); antes = m; };
  function suelta(avisa = true) { if (!inv) return; const v = inv; inv = null; botones(0); try { v.pc.close(); } catch {} if (avisa && abierta) estado('abierta', codigo); }
  function elige() {
    codigo = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000);
    c?.cierra(); let mio = false;
    c = canal(codigo, (ev, p) => mensaje(ev, p), e => {
      if (e === 'error') { if (!abierta) { cierra(); estado('error'); } return; }
      if (mio || abierta) return;
      mio = true; c.di('hay'); // ¿alguien ya usa este código?
      prueba = setTimeout(() => { abierta = true; estado('abierta', codigo); }, 900);
    });
  }
  async function mensaje(ev, p) {
    if (ev === 'ocupado' && !abierta) { clearTimeout(prueba); if (++intentos < 8) elige(); else { cierra(); estado('error'); } return; }
    if (!abierta) return;
    if (ev === 'hay') return c.di('ocupado');
    if (ev === 'hola' && p.id) {
      if (inv && inv.id !== p.id && (inv.listo || Date.now() - inv.t < 15000)) return c.di('llena', { para: p.id });
      if (inv && inv.id === p.id && inv.n === p.n) { if (inv.sdp && !inv.listo) c.di('oferta', { para: p.id, n: p.n, sdp: inv.sdp }); return; }
      suelta(false);
      const pc = new RTCPeerConnection({ iceServers: SALA.hielo }), v = inv = { id: p.id, n: p.n, pc, t: Date.now() };
      const dc = pc.createDataChannel('b', { negotiated: true, id: 1 });
      dc.onopen = () => { if (v !== inv) return; v.listo = true; v.dc = dc; dc.send(JSON.stringify(info)); if (document.hidden) dc.send('{"pausa":true}'); estado('conectada', codigo); };
      dc.onmessage = e => { if (v !== inv) return; if (e.data === 'adios') suelta(); else { const m = +e.data; if (Number.isInteger(m)) botones(m & 4095); } };
      dc.onclose = () => v === inv && suelta();
      pc.onconnectionstatechange = () => { if (v === inv && pc.connectionState === 'failed') suelta(); };
      const s = pistas();
      for (const t of s.getTracks()) {
        const tx = pc.addTrack(t, s);
        if (t.kind === 'video') try { const q = tx.getParameters(); q.degradationPreference = 'maintain-framerate'; for (const x of q.encodings || []) x.maxBitrate = 4e6; tx.setParameters(q).catch(() => {}); } catch {}
      }
      try {
        await pc.setLocalDescription(await pc.createOffer());
        v.sdp = await conRutas(pc);
        if (v === inv) c.di('oferta', { para: p.id, n: p.n, sdp: v.sdp });
      } catch { if (v === inv) suelta(); }
    }
    if (ev === 'respuesta' && inv && p.id === inv.id && p.n === inv.n && inv.pc.signalingState === 'have-local-offer')
      inv.pc.setRemoteDescription({ type: 'answer', sdp: p.sdp }).catch(() => suelta());
  }
  const pausa = () => { try { inv?.dc?.send(JSON.stringify({ pausa: document.hidden })); } catch {} };
  document.addEventListener('visibilitychange', pausa);
  function cierra() {
    clearTimeout(prueba); abierta = false; document.removeEventListener('visibilitychange', pausa);
    try { inv?.dc?.send('adios'); } catch {}
    const v = inv; inv = null; botones(0); c?.cierra(); if (v) setTimeout(() => v.pc.close(), 200);
  }
  elige();
  return { cierra };
}

// ---------- El invitado ----------
function salaInvitado(codigo, { video, info, estado }) {
  const id = crypto.getRandomValues(new Uint32Array(2)).join('');
  let n = 1, pc = null, dc = null, resp = null, fin = false, malas = 0, desde = Date.now(), t0 = 0, masc = 0;
  const c = canal(codigo, async (ev, p) => {
    if (fin || p.para !== id) return;
    if (ev === 'llena') return estado('llena');
    if (ev !== 'oferta' || p.n !== n) return;
    if (pc) { if (resp) c.di('respuesta', { id, n, sdp: resp }); return; }
    const x = pc = new RTCPeerConnection({ iceServers: SALA.hielo }); t0 = Date.now(); estado('conectando');
    const s = new MediaStream();
    x.ontrack = e => { s.addTrack(e.track); try { e.receiver.jitterBufferTarget = 0; } catch {} try { e.receiver.playoutDelayHint = 0; } catch {} video(s); };
    const d = x.createDataChannel('b', { negotiated: true, id: 1 });
    d.onopen = () => { if (x !== pc) return; dc = d; malas = 0; d.send(String(masc)); estado('conectado'); };
    d.onmessage = e => { if (x !== pc) return; if (e.data === 'adios') { cierra(false); estado('fin'); } else try { info(JSON.parse(e.data)); } catch {} };
    d.onclose = () => x === pc && otra();
    x.onconnectionstatechange = () => { if (x === pc && x.connectionState === 'failed') { malas++; otra(); } };
    try {
      await x.setRemoteDescription({ type: 'offer', sdp: p.sdp });
      await x.setLocalDescription(await x.createAnswer());
      const r = await conRutas(x);
      if (x === pc) { resp = r; c.di('respuesta', { id, n, sdp: r }); }
    } catch { if (x === pc) { malas++; otra(); } }
  }, e => { if (fin) return; if (e === 'unido') { if (!pc) c.di('hola', { id, n }); } else if (!dc) estado('error'); });
  function otra() { // se cortó o no conectó: se intenta de nuevo con el mismo código
    if (fin) return; try { pc?.close(); } catch {} pc = dc = resp = null; n++; desde = Date.now();
    if (malas >= 3) { cierra(false); return estado('sinruta'); }
    estado('buscando'); c.di('hola', { id, n });
  }
  const reloj = setInterval(() => {
    if (dc) return;
    if (pc) { if (Date.now() - t0 > 15000) { malas++; otra(); } return; }
    c.di('hola', { id, n });
    if (Date.now() - desde > 9000) estado('nadie');
  }, 1500);
  function cierra(di = true) { if (fin) return; fin = true; clearInterval(reloj); if (di) try { dc?.send('adios'); } catch {} c.cierra(); const x = pc; pc = dc = null; if (x) setTimeout(() => x.close(), 200); }
  return { cierra, botones(m) { if (m === masc) return; masc = m; try { dc?.send(String(m)); } catch {} } };
}
