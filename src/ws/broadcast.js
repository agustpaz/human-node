let broadcastFn = () => 0;

function setBroadcast(fn) {
  broadcastFn = fn;
}

function broadcast(room, payload, evento) {
  return broadcastFn(room, payload, evento);
}

export { setBroadcast, broadcast };
