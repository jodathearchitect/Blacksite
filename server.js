
const { WebSocketServer, WebSocket } = require('ws');

const wss = new WebSocketServer({
  port: process.env.PORT || 8080,
  perMessageDeflate: false
});

const players = new Map();

function broadcast(data, except) {
  const msg = JSON.stringify(data);
  for (const client of wss.clients) {
    if (client !== except && client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

wss.on('connection', ws => {
  ws.id = Math.random().toString(36).slice(2, 10);
  ws.player = {
    id: ws.id, name: 'Operator',
    x: 0, y: 1.7, z: 8, yaw: 0
  };

  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw.toString()); } catch { return; }

    if (m.t === 'join') {
      ws.player.name = String(m.name || 'Operator').slice(0, 16);
      ws.send(JSON.stringify({
        t: 'init', id: ws.id,
        players: [...players.values()]
      }));
      players.set(ws.id, ws.player);
      broadcast({ t: 'join', id: ws.id, name: ws.player.name }, ws);
    }

    if (m.t === 'state' && players.has(ws.id)) {
      Object.assign(ws.player, {
        x: Number(m.x) || 0,
        y: Number(m.y) || 1.7,
        z: Number(m.z) || 0,
        yaw: Number(m.yaw) || 0
      });
    }

    if (m.t === 'shot') {
      broadcast({ t: 'shot', id: ws.id, name: ws.player.name }, ws);
    }
  });

  ws.on('close', () => {
    players.delete(ws.id);
    broadcast({ t: 'leave', id: ws.id, name: ws.player.name });
  });
});

setInterval(() => {
  broadcast({
    t: 'state',
    players: [...players.values()]
  });
}, 50);

console.log('BLACKSITE multiplayer server running');
