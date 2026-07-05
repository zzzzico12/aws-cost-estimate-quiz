import type { HostResetSession } from "@quiz/shared";
import { broadcastState } from "../../lib/broadcast.js";
import { resetSessionState } from "../../lib/sessionState.js";
import { deleteAllVotesForSession } from "../../lib/votes.js";
import { clearScoresForSession } from "../../lib/scores.js";

export async function hostResetSession(
  apiEndpoint: string,
  message: HostResetSession
): Promise<void> {
  await Promise.all([
    deleteAllVotesForSession(message.sessionId),
    clearScoresForSession(message.sessionId),
  ]);
  await resetSessionState(message.sessionId);
  await broadcastState(apiEndpoint, message.sessionId);
}
