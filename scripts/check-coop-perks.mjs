import WebSocket from 'ws';

const room = `TEST${Date.now().toString(36).slice(-4).toUpperCase()}`;
const clients = [
  { perk: 'medic', weapon: 'smg' },
  { perk: 'juggernaut', weapon: 'ak' },
].map(({ perk, weapon }) => {
  const ws = new WebSocket('ws://localhost:2567');
  return { ws, perk, weapon };
});

const states = await Promise.all(clients.map(({ ws, perk, weapon }) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timed out waiting for co-op state')), 5000);
  ws.on('open', () => {
    ws.send(JSON.stringify({ type: 'join', room, mode: 'dungeon' }));
    ws.send(JSON.stringify({ type: 'loadout', weapon, loadout: { optic: false, grip: false, magazine: false }, perk }));
  });
  ws.on('message', (raw) => {
    const message = JSON.parse(String(raw));
    if (message.type !== 'state' || message.state.players.length < 2) return;
    clearTimeout(timer);
    resolve(message.state.players.map((player) => ({ id: player.id, perk: player.perk })));
  });
})));

for (const client of clients) client.ws.close();
const expected = new Set(['medic', 'juggernaut']);
const actual = new Set(states[0].map((player) => player.perk));
if ([...expected].some((perk) => !actual.has(perk))) {
  console.error(JSON.stringify({ ok: false, states }));
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, room, states }));
