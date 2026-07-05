const SESSION_KEY = "quiz:hostSessionId";
const TOKEN_KEY = "quiz:hostToken";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export interface HostCredentials {
  sessionId: string;
  hostToken: string;
}

function randomCode(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

// The host token is a private secret, separate from the session ID: the
// session ID ends up public (embedded in the viewer QR code), so it can't
// double as proof that a given browser is the legitimate host.
function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getOrCreateHostCredentials(): HostCredentials {
  const existingSessionId = localStorage.getItem(SESSION_KEY);
  const existingToken = localStorage.getItem(TOKEN_KEY);
  if (existingSessionId && existingToken) {
    return { sessionId: existingSessionId, hostToken: existingToken };
  }
  return createNewHostCredentials();
}

export function createNewHostCredentials(): HostCredentials {
  const sessionId = randomCode();
  const hostToken = randomToken();
  localStorage.setItem(SESSION_KEY, sessionId);
  localStorage.setItem(TOKEN_KEY, hostToken);
  return { sessionId, hostToken };
}
