import { connect } from 'cloudflare:sockets';

export async function openMailSocket(hostname, port) {
  const socket = connect({ hostname, port }, { secureTransport: 'on', allowHalfOpen: false });
  await socket.opened;
  return socket;
}
