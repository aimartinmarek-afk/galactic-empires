// Autoritativní herní server: místnosti, lobby, synchronizace, chat, znovupřipojení.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Game } from '../shared/sim.js';
import { RACE_LIST, BIOME_LIST, PLAYER_COLORS } from '../shared/data.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PORT || 8080);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u === '/') u = '/index.html';
  const file = path.normalize(u.startsWith('/shared/') ? path.join(ROOT, u) : path.join(ROOT, 'client', u));
  if (!file.startsWith(ROOT)) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(data);
  });
});
const wss = new WebSocketServer({ server, maxPayload: 1 << 16 });

const rooms = new Map(); let nextRoom = 1;
const clients = new Map(); // ws -> {name, token, room, slot}
const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const rndTok = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function roomPublic(r) { return { id: r.id, name: r.name, priv: !!r.pw, players: r.slots.filter(s => !s.ai).length, total: r.slots.length, max: r.max, started: !!r.game, host: r.slots[r.host]?.name }; }
function lobbyState(r) { return { id: r.id, name: r.name, host: r.host, max: r.max, settings: r.settings, started: !!r.game, slots: r.slots.map(s => ({ name: s.name, race: s.race, color: s.color, team: s.team, biome: s.biome, ai: s.ai, ready: s.ready, connected: !!s.ws || !!s.ai })) }; }
function broadcastRoom(r, o) { for (const s of r.slots) if (s.ws) send(s.ws, o); }
function pushLobby(r) { broadcastRoom(r, { t: 'lobby', room: lobbyState(r) }); }
function pushRooms() { const list = [...rooms.values()].filter(r => !r.pw || true).map(roomPublic); for (const [ws, c] of clients) if (!c.room) send(ws, { t: 'rooms', list }); }

function newSlot(ws, name, i) { return { name, ws, token: ws ? clients.get(ws).token : null, race: RACE_LIST[i % RACE_LIST.length], color: i % PLAYER_COLORS.length, team: i, biome: BIOME_LIST[i % 4], ai: null, ready: false }; }
function freeColor(r) { const used = new Set(r.slots.map(s => s.color)); for (let i = 0; i < PLAYER_COLORS.length; i++) if (!used.has(i)) return i; return 0; }

function startGame(r) {
  if (r.game || r.slots.length < 2) return;
  const setup = { seed: r.settings.seed, start: r.settings.start, speed: r.settings.speed, neutral: r.settings.neutral, players: r.slots.map(s => ({ name: s.name, race: s.race, color: s.color, team: s.team, ai: s.ai, biome: s.biome })) };
  r.game = new Game(setup); r.setup = setup;
  r.slots.forEach((s, i) => { if (s.ws) send(s.ws, { t: 'start', pid: i, info: r.game.staticInfo(), setup }); });
  const tickMs = 1000 / 20;
  r.timer = setInterval(() => {
    const g = r.game; if (!g) return;
    const steps = r.settings.speed || 1;
    for (let k = 0; k < steps; k++) {
      g.step();
      if (g.tick % 2 === 0 || g.over) {
        r.slots.forEach((s, i) => { if (s.ws) send(s.ws, { t: 'snap', s: g.snapshot(i) }); });
        g.clearEvents();
      }
      if (g.over) break;
    }
    if (g.over && !r.endedAt) { r.endedAt = Date.now(); }
    if (r.endedAt && Date.now() - r.endedAt > 20000) closeRoom(r);
    // prázdná místnost
    if (!r.slots.some(s => s.ws) && Date.now() - (r.emptySince || (r.emptySince = Date.now())) > 120000) closeRoom(r); else if (r.slots.some(s => s.ws)) r.emptySince = 0;
  }, tickMs);
  pushRooms();
}
function closeRoom(r) { clearInterval(r.timer); rooms.delete(r.id); for (const s of r.slots) if (s.ws) { const c = clients.get(s.ws); if (c) { c.room = null; c.slot = -1; } send(s.ws, { t: 'closed' }); } pushRooms(); }
function leaveRoom(ws) {
  const c = clients.get(ws); if (!c || !c.room) return; const r = c.room; const i = c.slot;
  c.room = null; c.slot = -1;
  if (!r.game) { // v lobby – odstranit slot
    r.slots.splice(i, 1);
    if (!r.slots.some(s => !s.ai)) { rooms.delete(r.id); pushRooms(); return; }
    if (r.host >= r.slots.length || r.slots[r.host].ai) r.host = r.slots.findIndex(s => !s.ai);
    else if (i < r.host) r.host--;
    // přečíslovat odkazy klientů
    r.slots.forEach((s, k) => { if (s.ws) clients.get(s.ws).slot = k; });
    pushLobby(r);
  } else { r.slots[i].ws = null; broadcastRoom(r, { t: 'chat', from: '*', text: `${r.slots[i].name} se odpojil / disconnected`, sys: 1 }); }
  pushRooms();
}

wss.on('connection', (ws) => {
  clients.set(ws, { name: 'Player', token: rndTok(), room: null, slot: -1 });
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const c = clients.get(ws); if (!c) return;
    switch (m.t) {
      case 'hello': {
        c.name = String(m.name || 'Player').slice(0, 20);
        // znovupřipojení
        if (m.token) for (const r of rooms.values()) { const i = r.slots.findIndex(s => s.token === m.token && !s.ai); if (i >= 0) { c.token = m.token; c.room = r; c.slot = i; if (r.slots[i].ws && r.slots[i].ws !== ws) try { r.slots[i].ws.close(); } catch { } r.slots[i].ws = ws; send(ws, { t: 'welcome', token: c.token, name: c.name, resumed: true });
          if (r.game) { send(ws, { t: 'start', pid: i, info: r.game.staticInfo(), setup: r.setup, resumed: true }); broadcastRoom(r, { t: 'chat', from: '*', text: `${r.slots[i].name} se znovu připojil / reconnected`, sys: 1 }); } else send(ws, { t: 'lobby', room: lobbyState(r) }); return; } }
        send(ws, { t: 'welcome', token: c.token, name: c.name });
        send(ws, { t: 'rooms', list: [...rooms.values()].map(roomPublic) });
        break;
      }
      case 'rooms': send(ws, { t: 'rooms', list: [...rooms.values()].map(roomPublic) }); break;
      case 'create': {
        if (c.room) return;
        const r = { id: nextRoom++, name: String(m.name || c.name + "'s game").slice(0, 28), pw: m.pw ? String(m.pw).slice(0, 20) : '', max: Math.max(2, Math.min(16, m.max | 0 || 8)), host: 0, slots: [], settings: { seed: (Math.random() * 1e6) | 0, start: 'normal', speed: 1, neutral: 4 }, game: null };
        r.slots.push(newSlot(ws, c.name, 0)); rooms.set(r.id, r); c.room = r; c.slot = 0; pushLobby(r); pushRooms(); break;
      }
      case 'join': {
        const r = rooms.get(m.id); if (!r || c.room) return;
        if (r.pw && r.pw !== m.pw) return send(ws, { t: 'error', m: 'badpw' });
        if (r.game) return send(ws, { t: 'error', m: 'started' });
        if (r.slots.length >= r.max) return send(ws, { t: 'error', m: 'full' });
        const s = newSlot(ws, c.name, r.slots.length); s.color = freeColor(r); s.team = r.slots.length; r.slots.push(s); c.room = r; c.slot = r.slots.length - 1; pushLobby(r); pushRooms(); break;
      }
      case 'leave': leaveRoom(ws); send(ws, { t: 'rooms', list: [...rooms.values()].map(roomPublic) }); break;
      case 'slot': { // změna vlastního slotu / hostem slotu AI
        const r = c.room; if (!r || r.game) return; const i = (m.i != null && c.slot === r.host) ? m.i : c.slot; const s = r.slots[i]; if (!s) return;
        if (i !== c.slot && !s.ai) return;
        if (RACE_LIST.includes(m.race)) s.race = m.race;
        if (BIOME_LIST.includes(m.biome)) s.biome = m.biome;
        if (m.color != null && !r.slots.some((o, k) => k !== i && o.color === m.color)) s.color = m.color | 0;
        if (m.team != null) s.team = Math.max(0, Math.min(15, m.team | 0));
        if (m.ai !== undefined && c.slot === r.host && s.ai) s.ai = ['easy', 'normal', 'hard'].includes(m.ai) ? m.ai : 'normal';
        pushLobby(r); break;
      }
      case 'addai': {
        const r = c.room; if (!r || r.game || c.slot !== r.host || r.slots.length >= r.max) return;
        const n = r.slots.length; const s = { name: 'AI ' + (n + 1), ws: null, token: null, race: RACE_LIST[(n * 2 + 1) % RACE_LIST.length], color: freeColor(r), team: n, biome: BIOME_LIST[n % BIOME_LIST.length], ai: m.diff || 'normal', ready: true };
        r.slots.push(s); pushLobby(r); pushRooms(); break;
      }
      case 'kick': { const r = c.room; if (!r || r.game || c.slot !== r.host || m.i === c.slot) return; const s = r.slots[m.i]; if (!s) return; if (s.ws) { const cc = clients.get(s.ws); cc.room = null; cc.slot = -1; send(s.ws, { t: 'closed' }); } r.slots.splice(m.i, 1); if (m.i < r.host) r.host--; r.slots.forEach((q, k) => { if (q.ws) clients.get(q.ws).slot = k; }); pushLobby(r); pushRooms(); break; }
      case 'settings': {
        const r = c.room; if (!r || r.game || c.slot !== r.host) return;
        if (m.start && ['normal', 'rich', 'sandbox'].includes(m.start)) r.settings.start = m.start;
        if (m.speed) r.settings.speed = Math.max(1, Math.min(3, m.speed | 0));
        if (m.neutral != null) r.settings.neutral = Math.max(2, Math.min(8, m.neutral | 0));
        if (m.seed) r.settings.seed = m.seed | 0;
        pushLobby(r); break;
      }
      case 'start': { const r = c.room; if (!r || c.slot !== r.host) return; startGame(r); break; }
      case 'cmd': {
        const r = c.room; if (!r || !r.game || c.slot < 0) return;
        if (m.c && typeof m.c === 'object' && typeof m.c.c === 'string') r.game.command(c.slot, m.c);
        break;
      }
      case 'chat': {
        const r = c.room; if (!r) return; const text = String(m.text || '').slice(0, 200); if (!text) return;
        const msg = { t: 'chat', from: c.name, color: r.slots[c.slot]?.color, text, team: !!m.team };
        if (m.team && r.game) { const tm = r.game.players[c.slot].team; r.slots.forEach((s, i) => { if (s.ws && r.game.players[i].team === tm) send(s.ws, msg); }); } else broadcastRoom(r, msg);
        break;
      }
    }
  });
  ws.on('close', () => { leaveRoom(ws); clients.delete(ws); });
  ws.on('error', () => { });
});
server.listen(PORT, () => console.log(`GALACTIC EMPIRES server: http://localhost:${PORT}`));
