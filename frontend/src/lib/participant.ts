const STORAGE_KEY = "quiz:participant";

export interface Participant {
  participantId: string;
  displayName: string;
  sessionId: string;
}

// The stored nickname is scoped to the session it was entered for. When the
// host starts a new session (new sessionId), the stored participant no
// longer matches, so the viewer is asked for their nickname again instead of
// silently carrying the old one over.
export function getParticipantForSession(sessionId: string): Participant | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const participant = JSON.parse(raw) as Participant;
    if (participant.sessionId !== sessionId) return null;
    return participant;
  } catch {
    return null;
  }
}

export function saveParticipant(displayName: string, sessionId: string): Participant {
  const participant: Participant = {
    participantId: crypto.randomUUID(),
    displayName,
    sessionId,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(participant));
  return participant;
}
