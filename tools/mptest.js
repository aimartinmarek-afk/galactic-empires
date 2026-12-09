import WebSocket from 'ws';
const mk = (name) => new Promise(res => { const ws = new WebSocket('ws://localhost:8080'); const c = { ws, name, msgs: [], snaps: 0, last: null }; ws.on('message', d => { const m = JSON.parse(d); if (m.t === 'snap') { c.snaps++; c.last = m.s; } else c.msgs.push(m); if (m.t === 'start') { c.pid = m.pid; c.info = m.info; } if (m.t === 'welcome') res(c); }); ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', name }))); c.send = o => ws.send(JSON.stringify(o)); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = await mk('Alice'), B = await mk('Bob');
A.send({ t: 'create', name: 'test', max: 4 }); await sleep(300);
const room = A.msgs.filter(m => m.t === 'lobby').pop().room; console.log('room', room.id, 'slots', room.slots.length);
B.send({ t: 'join', id: room.id }); await sleep(300);
A.send({ t: 'settings', start: 'rich', speed: 3 }); A.send({ t: 'chat', text: 'ahoj' }); await sleep(200);
console.log('Bob got chat:', B.msgs.some(m => m.t === 'chat' && m.text === 'ahoj'));
A.send({ t: 'start' }); await sleep(2500);
console.log('started pids', A.pid, B.pid, 'snaps', A.snaps, B.snaps);
// každý hráč vidí jen své (mlha)
const own = (c, p) => c.last.ents.filter(r => r[2] === p).length;
console.log('A sees own', own(A, A.pid), 'enemy', own(A, B.pid), '| B sees own', own(B, B.pid), 'enemy', own(B, A.pid));
// příkaz: A staví kasárna/produkuje, B nesmí řídit cizí
const bar = A.last.ents.find(r => r[2] === A.pid && A.info && true);
const hqA = A.last.ents.find(r => r[2] === A.pid && r[9] !== undefined);
const w = A.last.ents.filter(r => r[2] === A.pid);
const before = A.last.res.iron; A.send({ t: 'cmd', c: { c: 'surrender' } }); // nejdřív test cizího příkazu níže
await sleep(100);
console.log('Alice alive after own surrender cmd sent?', 'see below');
await sleep(2000);
console.log('alive', JSON.stringify(A.last.alive), 'over', JSON.stringify(A.last.over));
B.send({ t: 'chat', text: 'gg' }); await sleep(200); console.log('Alice got gg:', A.msgs.some(m => m.t === 'chat' && m.text === 'gg'));
// reconnect Bob
const tok = B.msgs.find(m => m.t === 'welcome')?.token; B.ws.close(); await sleep(300);
const B2 = await new Promise(res => { const ws = new WebSocket('ws://localhost:8080'); const c = { msgs: [] }; ws.on('message', d => { const m = JSON.parse(d); c.msgs.push(m); if (m.t === 'start') res(c); }); ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', name: 'Bob', token: tok }))); setTimeout(() => res(c), 3000); });
console.log('Bob reconnect resumed start:', B2.msgs.some(m => m.t === 'start' && m.resumed));
process.exit(0);
