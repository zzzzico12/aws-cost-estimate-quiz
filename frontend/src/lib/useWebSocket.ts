import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientMessage, Role, ServerMessage, StateMessage } from "@quiz/shared";
import { loadConfig } from "./config.js";

export type ConnectionStatus = "connecting" | "open" | "closed";

export interface UseWebSocketParams {
  sessionId: string;
  role: Role;
  participantId?: string;
  displayName?: string;
  hostToken?: string;
}

export interface QrCodeResult {
  shortUrl: string;
  qrBase64: string;
}

export interface UseWebSocketResult {
  status: ConnectionStatus;
  lastState: StateMessage | null;
  lastError: string | null;
  lastQrCode: QrCodeResult | null;
  send: (message: ClientMessage) => void;
}

const MAX_BACKOFF_MS = 10_000;

export function useWebSocket(params: UseWebSocketParams | null): UseWebSocketResult {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [lastState, setLastState] = useState<StateMessage | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastQrCode, setLastQrCode] = useState<QrCodeResult | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  const key = params
    ? `${params.sessionId}|${params.role}|${params.participantId ?? ""}|${params.displayName ?? ""}|${params.hostToken ?? ""}`
    : null;

  useEffect(() => {
    if (!params) return;
    let cancelled = false;
    let attempt = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    async function connect() {
      const { wsUrl } = await loadConfig();
      if (cancelled) return;

      const url = new URL(wsUrl);
      url.searchParams.set("session", params!.sessionId);
      url.searchParams.set("role", params!.role);
      if (params!.participantId) url.searchParams.set("participantId", params!.participantId);
      if (params!.displayName) url.searchParams.set("displayName", params!.displayName);
      if (params!.hostToken) url.searchParams.set("hostToken", params!.hostToken);

      setStatus("connecting");
      const socket = new WebSocket(url.toString());
      socketRef.current = socket;

      socket.onopen = () => {
        if (cancelled) return;
        attempt = 0;
        setStatus("open");
        socket.send(JSON.stringify({ action: "client:sync", sessionId: params!.sessionId }));
      };

      socket.onmessage = (event) => {
        if (cancelled) return;
        try {
          const message = JSON.parse(event.data) as ServerMessage;
          if (message.type === "state") {
            setLastState(message);
            setLastError(null);
          } else if (message.type === "error") {
            setLastError(message.message);
          } else if (message.type === "qrCode") {
            setLastQrCode({ shortUrl: message.shortUrl, qrBase64: message.qrBase64 });
          }
        } catch (err) {
          console.error("failed to parse server message", err);
        }
      };

      socket.onclose = () => {
        if (cancelled) return;
        setStatus("closed");
        const delay = Math.min(1000 * 2 ** attempt, MAX_BACKOFF_MS);
        attempt += 1;
        retryTimer = setTimeout(connect, delay);
      };

      socket.onerror = () => {
        socket.close();
      };
    }

    connect();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      socketRef.current?.close();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Stable identity (no deps besides the ref) so effects that call send()
  // and schedule a timer off of it — like the host's voting auto-close —
  // don't get their dependency array invalidated, and their timer cleared,
  // on every unrelated state broadcast (e.g. a viewer casting a vote).
  const send = useCallback((message: ClientMessage) => {
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }, []);

  return { status, lastState, lastError, lastQrCode, send };
}
