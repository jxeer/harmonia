// Frontend WebSocket client.
//
// Connects to the backend's `/ws` endpoint and dispatches incoming
// `new_message` events into the React Query cache so message lists
// update in real time without polling.
//
// Auth: the browser sends the session cookie automatically with the
// upgrade request, so no client-side auth handshake is needed. The
// server reads userId from the session and closes the socket if
// there's no session.
//
// Reconnect: on close (or any error), reconnect after a short delay.
// Backoff is fixed at 1s — this is a weekend MVP, not Slack.
//
// Vite: configure `VITE_WS_URL` to the absolute wss:// origin of the
// backend (Vercel rewrites don't proxy WebSocket upgrades). For local
// dev against `npm run dev`, leave it unset and the client falls back
// to `window.location.origin`.

import type { QueryClient } from "@tanstack/react-query";

let socket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

function resolveWsUrl(): string {
  const fromEnv = (import.meta as any).env?.VITE_WS_URL as string | undefined;
  if (fromEnv) return fromEnv.replace(/\/$/, "") + "/ws";
  // Local dev: same origin as the page (Vite proxies /ws in dev if needed,
  // or Vite serves Express in the same process via the configured dev script).
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws`;
}

export function connectWs(queryClient: QueryClient): void {
  const url = resolveWsUrl();

  // Don't double-connect.
  if (socket && socket.readyState <= WebSocket.OPEN) return;

  socket = new WebSocket(url);

  socket.onopen = () => {
    // No handshake — server reads userId from session cookie on upgrade.
  };

  socket.onmessage = (event) => {
    try {
      const payload = JSON.parse(event.data);
      if (payload?.type === "new_message" && payload.data) {
        // Append the new message to the cached list. Server broadcasts
        // to BOTH sender and receiver so this fires for whichever side
        // is viewing. Dedup by id to avoid duplicates if the REST POST
        // already added it optimistically.
        const incoming = payload.data;
        queryClient.setQueryData<any[]>(["/api/messages"], (old) => {
          if (!Array.isArray(old)) return [incoming];
          if (old.some((m) => m.id === incoming.id)) return old;
          return [...old, incoming];
        });
      } else if (payload?.type === "pong") {
        // Heartbeat — keepalive from server; nothing to do.
      }
    } catch {
      // Ignore malformed payloads.
    }
  };

  socket.onclose = (event) => {
    socket = null;
    // 1008 = auth required; don't reconnect.
    if (event.code === 1008) return;
    // Otherwise retry in 1s.
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => connectWs(queryClient), 1000);
  };

  socket.onerror = () => {
    // Let onclose handle reconnect.
    socket?.close();
  };
}

export function disconnectWs(): void {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (socket) {
    socket.close();
    socket = null;
  }
}
