'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const CATEGORIES = require('./questions');

const PORT = Number(process.env.PORT) || 3000;
const SPEED = Number(process.env.SPEED) || 1; // >1 speeds timers up (for testing)
const T = ms => Math.round(ms / SPEED);
const CFG = {
  rounds: 10, perRound: 3,
  qTime: T(20000), ansTime: T(10000), revealTime: T(4200), introTime: T(4200),
  elimTime: T(9000), minTime: T(6000),
  penalty: 25, base: 100, drop: 40, maxPlayers: 12,
};
const TEAM_NAMES = [['Blaze', 'Frost'], ['Thunder', 'Tide'], ['Lions', 'Eagles'], ['Comets', 'Vipers']];

const rooms = new Map();
const rnd = n => Math.floor(Math.random() * n);
const uid = () => crypto.randomBytes(6).toString('hex');
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function newCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c;
  do { c = ''; for (let i = 0; i < 4; i++) c += L[rnd(L.length)]; } while (rooms.has(c));
  return c;
}

/* ---------- answer matching ---------- */
function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9. ]/g, '').replace(/\.+$/, '').replace(/\s+/g, ' ').trim();
}
const stripArticle = s => s.replace(/^(the|a|an) /, '');
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function isCorrect(input, answers) {
  const g = stripArticle(norm(input)); if (!g) return false;
  for (const raw of answers) {
    const a = stripArticle(norm(raw));
    if (g === a) return true;
    if (!/\d/.test(a) && a.length >= 5 && lev(g, a) <= (a.length >= 10 ? 2 : 1)) return true;
  }
  return false;
}

/* ---------- rooms ---------- */
function createRoom() {
  const code = newCode();
  const room = {
    code, players: new Map(), hostId: null, phase: 'lobby', mode: null,
    round: 0, qIdx: 0, rounds: [], teamNames: { A: 'Blaze', B: 'Frost' },
    timer: null, deadline: 0, locked: new Set(), buzzer: null, buzzPts: 0,
    lastWrong: null, winner: null, eliminated: null,
    qElapsed: 0, segStart: 0, running: false, cleanup: null,
  };
  rooms.set(code, room);
  return room;
}
function cleanName(room, raw) {
  const n = String(raw || '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Player';
  const taken = new Set([...room.players.values()].map(p => p.name.toLowerCase()));
  let out = n, i = 2;
  while (taken.has(out.toLowerCase())) { out = n.slice(0, 12) + i; i++; }
  return out;
}
function addPlayer(room, ws, name) {
  const p = { id: uid(), name: cleanName(room, name), ws, score: 0, correct: 0, team: null, alive: true, dropTimer: null };
  room.players.set(p.id, p);
  ws.ctx = { code: room.code, id: p.id };
  if (!room.hostId) room.hostId = p.id;
  return p;
}
const isConn = p => !!p.ws && p.ws.readyState === 1;
function ensureHost(room) {
  const h = room.players.get(room.hostId);
  if (h && isConn(h)) return;
  const next = [...room.players.values()].find(isConn);
  if (next) room.hostId = next.id;
}
function send(ws, obj) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); }
function setTimer(room, ms, fn) {
  clearTimeout(room.timer);
  room.deadline = Date.now() + ms;
  room.timer = setTimeout(() => { room.timer = null; fn(); }, ms);
}
const elapsed = room => room.qElapsed + (room.running ? Date.now() - room.segStart : 0);

function view(room, pid) {
  const players = [...room.players.values()].map(p => ({
    id: p.id, name: p.name, score: p.score, correct: p.correct, team: p.team,
    alive: p.alive, connected: isConn(p), locked: room.locked.has(p.id),
  }));
  const s = {
    t: 'state', now: Date.now(), you: pid, code: room.code, hostId: room.hostId, phase: room.phase,
    mode: room.mode, round: room.round, totalRounds: CFG.rounds, qIdx: room.qIdx, perRound: CFG.perRound,
    players, teamNames: room.teamNames,
    board: room.rounds.map(r => ({ name: r.cat.name, icon: r.cat.icon })),
    limits: { q: CFG.qTime, a: CFG.ansTime, base: CFG.base, drop: CFG.drop, penalty: CFG.penalty },
  };
  const r = room.rounds[room.round - 1];
  if (r && ['intro', 'question', 'answering', 'reveal'].includes(room.phase)) s.cat = { name: r.cat.name, icon: r.cat.icon };
  if (r && ['question', 'answering', 'reveal'].includes(room.phase)) {
    const q = r.qs[room.qIdx];
    s.q = { text: q.q, emoji: q.emoji || null, img: q.img || null };
    s.elapsed = Math.min(elapsed(room), CFG.qTime);
    s.running = room.running;
    s.buzzer = room.buzzer;
    s.lastWrong = room.lastWrong;
    if (room.phase === 'answering') s.ansDeadline = room.deadline;
    if (room.phase === 'reveal') { s.answer = q.a[0]; s.winner = room.winner; }
  }
  if (room.phase === 'elimination') s.eliminated = room.eliminated;
  return s;
}
function broadcast(room) {
  for (const p of room.players.values()) if (isConn(p)) send(p.ws, view(room, p.id));
}

/* ---------- game flow ---------- */
function startGame(room) {
  const ps = shuffle([...room.players.values()]);
  for (const p of ps) { p.score = 0; p.correct = 0; p.alive = true; p.team = null; }
  room.teamNames = (() => { const [a, b] = TEAM_NAMES[rnd(TEAM_NAMES.length)]; return { A: a, B: b }; })();
  if (ps.length % 2 === 0) { room.mode = 'teams'; ps.forEach((p, i) => { p.team = i % 2 ? 'B' : 'A'; }); }
  else room.mode = 'ffa';
  room.rounds = shuffle(CATEGORIES).slice(0, CFG.rounds).map(cat => ({
    cat: { name: cat.name, icon: cat.icon },
    qs: shuffle(cat.qs).slice(0, CFG.perRound),
  }));
  room.round = 0; room.eliminated = null;
  nextRound(room);
}
function nextRound(room) {
  room.round++; room.qIdx = 0; room.phase = 'intro';
  room.locked = new Set(); room.buzzer = null; room.lastWrong = null; room.winner = null;
  setTimer(room, CFG.introTime, () => startQuestion(room));
  broadcast(room);
}
function startQuestion(room) {
  room.phase = 'question'; room.locked = new Set(); room.buzzer = null; room.lastWrong = null; room.winner = null;
  room.qElapsed = 0; room.segStart = Date.now(); room.running = true;
  setTimer(room, CFG.qTime, () => reveal(room, null));
  broadcast(room);
}
function resumeQuestion(room) {
  const remaining = Math.max(CFG.qTime - room.qElapsed, CFG.minTime);
  room.qElapsed = CFG.qTime - remaining;
  room.segStart = Date.now(); room.running = true; room.phase = 'question'; room.buzzer = null;
  setTimer(room, remaining, () => reveal(room, null));
  broadcast(room);
}
function reveal(room, winnerId, pts) {
  room.running = false; room.phase = 'reveal'; room.buzzer = null;
  const w = winnerId && room.players.get(winnerId);
  room.winner = w ? { id: w.id, name: w.name, team: w.team, pts } : null;
  setTimer(room, CFG.revealTime, () => afterReveal(room));
  broadcast(room);
}
function afterReveal(room) {
  room.qIdx++;
  if (room.qIdx < CFG.perRound) return startQuestion(room);
  if (room.mode === 'ffa' && room.round === 1) return eliminate(room);
  if (room.round >= CFG.rounds) return finish(room);
  nextRound(room);
}
function eliminate(room) {
  const alive = [...room.players.values()].filter(p => p.alive);
  alive.sort((a, b) => a.score - b.score || a.correct - b.correct || Math.random() - 0.5);
  const out = alive[0];
  out.alive = false;
  room.eliminated = { id: out.id, name: out.name, score: out.score };
  const rest = shuffle(alive.slice(1));
  const half = rest.length / 2;
  rest.forEach((p, i) => { p.team = i < half ? 'A' : 'B'; });
  room.mode = 'teams'; room.phase = 'elimination'; room.running = false;
  setTimer(room, CFG.elimTime, () => (room.round >= CFG.rounds ? finish(room) : nextRound(room)));
  broadcast(room);
}
function finish(room) { clearTimeout(room.timer); room.phase = 'final'; room.running = false; broadcast(room); }

function buzz(room, p) {
  if (room.phase !== 'question' || !p.alive || room.locked.has(p.id)) return;
  room.qElapsed += Date.now() - room.segStart; room.running = false;
  const frac = Math.min(room.qElapsed / CFG.qTime, 1);
  room.buzzPts = Math.round((CFG.base - CFG.drop * frac) / 5) * 5;
  room.phase = 'answering'; room.buzzer = p.id; room.lastWrong = null;
  setTimer(room, CFG.ansTime, () => judge(room, p, ''));
  broadcast(room);
}
function judge(room, p, text) {
  if (room.phase !== 'answering' || room.buzzer !== p.id) return;
  const q = room.rounds[room.round - 1].qs[room.qIdx];
  if (text && isCorrect(text, q.a)) {
    p.score += room.buzzPts; p.correct++;
    return reveal(room, p.id, room.buzzPts);
  }
  p.score -= CFG.penalty;
  room.locked.add(p.id);
  room.lastWrong = { id: p.id, name: p.name, text: String(text || '').slice(0, 60) || '(no answer)' };
  const contenders = [...room.players.values()].filter(x => x.alive && isConn(x) && !room.locked.has(x.id));
  if (!contenders.length) return reveal(room, null);
  resumeQuestion(room);
}
function resetToLobby(room) {
  clearTimeout(room.timer);
  for (const p of [...room.players.values()]) {
    if (!isConn(p)) room.players.delete(p.id);
    else { p.score = 0; p.correct = 0; p.alive = true; p.team = null; }
  }
  room.phase = 'lobby'; room.mode = null; room.round = 0; room.rounds = []; room.eliminated = null;
  room.locked = new Set(); room.buzzer = null; room.winner = null; room.lastWrong = null;
  ensureHost(room);
  broadcast(room);
}

/* ---------- messages ---------- */
function handle(ws, m) {
  if (!m || typeof m !== 'object') return;
  const t = m.t;
  if (t === 'create') {
    if (ws.ctx) return;
    const room = createRoom(); addPlayer(room, ws, m.name); return broadcast(room);
  }
  if (t === 'join') {
    if (ws.ctx) return;
    const room = rooms.get(String(m.code || '').toUpperCase().trim());
    if (!room) return send(ws, { t: 'error', m: 'Room not found. Check the code.' });
    if (room.phase !== 'lobby') return send(ws, { t: 'error', m: 'That game has already started.' });
    if (room.players.size >= CFG.maxPlayers) return send(ws, { t: 'error', m: 'That room is full.' });
    addPlayer(room, ws, m.name); return broadcast(room);
  }
  if (t === 'rejoin') {
    const room = rooms.get(String(m.code || ''));
    const p = room && room.players.get(String(m.id || ''));
    if (!p) return send(ws, { t: 'error', m: 'Session expired.', fatal: true });
    if (p.ws && p.ws !== ws) { p.ws.ctx = null; try { p.ws.close(); } catch (e) { /* ignore */ } }
    p.ws = ws; ws.ctx = { code: room.code, id: p.id };
    clearTimeout(room.cleanup); clearTimeout(p.dropTimer);
    ensureHost(room);
    return broadcast(room);
  }
  const ctx = ws.ctx; if (!ctx) return;
  const room = rooms.get(ctx.code); if (!room) return;
  const p = room.players.get(ctx.id); if (!p) return;
  switch (t) {
    case 'start':
      if (room.hostId !== p.id || room.phase !== 'lobby') return;
      for (const q of [...room.players.values()]) if (!isConn(q)) room.players.delete(q.id);
      if (room.players.size < 2) return send(ws, { t: 'error', m: 'Need at least 2 players to start.' });
      return startGame(room);
    case 'buzz': return buzz(room, p);
    case 'answer': return judge(room, p, String(m.text || '').slice(0, 80));
    case 'again': if (room.hostId === p.id && room.phase === 'final') resetToLobby(room); return;
    case 'leave': {
      ws.ctx = null; p.ws = null;
      if (room.phase === 'lobby') room.players.delete(p.id);
      ensureHost(room); send(ws, { t: 'left' }); afterDisconnect(room); return;
    }
  }
}
function afterDisconnect(room) {
  if (![...room.players.values()].some(isConn)) {
    clearTimeout(room.cleanup);
    room.cleanup = setTimeout(() => {
      if (![...room.players.values()].some(isConn)) { clearTimeout(room.timer); rooms.delete(room.code); }
    }, 10 * 60 * 1000);
  }
  broadcast(room);
}
function onClose(ws) {
  const ctx = ws.ctx; if (!ctx) return;
  const room = rooms.get(ctx.code); const p = room && room.players.get(ctx.id);
  if (!p || p.ws !== ws) return;
  p.ws = null;
  if (room.phase === 'lobby') {
    clearTimeout(p.dropTimer);
    p.dropTimer = setTimeout(() => {
      if (!p.ws && room.phase === 'lobby') { room.players.delete(p.id); ensureHost(room); afterDisconnect(room); }
    }, 30000);
  }
  ensureHost(room);
  afterDisconnect(room);
}

/* ---------- http + ws ---------- */
const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/health') { res.writeHead(200); return res.end('ok'); }
  const rel = url === '/' ? 'index.html' : url.replace(/^\/+/, '');
  const file = path.normalize(path.join(__dirname, 'public', rel));
  if (!file.startsWith(path.join(__dirname, 'public'))) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif' };
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});
const wss = new WebSocketServer({ server, maxPayload: 4096 });
wss.on('connection', ws => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', raw => { let m; try { m = JSON.parse(raw); } catch (e) { return; } try { handle(ws, m); } catch (e) { console.error(e); } });
  ws.on('close', () => onClose(ws));
  ws.on('error', () => {});
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; try { ws.ping(); } catch (e) { /* ignore */ } } }, 25000);

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  BUZZ FLOOR is live!\n');
  console.log(`  On this computer:   http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces()))
    for (const n of list || []) if (n.family === 'IPv4' && !n.internal) console.log(`  Friends on Wi-Fi:   http://${n.address}:${PORT}`);
  console.log('\n  Everyone must be on the same Wi-Fi/hotspot. Ctrl+C to stop.\n');
});

module.exports = { isCorrect };
