import type { HostCloseVoting } from "@quiz/shared";
import { broadcastState } from "../../lib/broadcast.js";
import { putSessionState } from "../../lib/sessionState.js";

export async function hostCloseVoting(
  apiEndpoint: string,
  message: HostCloseVoting
): Promise<void> {
  await putSessionState(message.sessionId, {
    phase: "VOTING_CLOSED",
    votingEndsAt: null,
  });
  await broadcastState(apiEndpoint, message.sessionId);
}
