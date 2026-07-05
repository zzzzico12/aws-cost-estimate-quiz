import type { HostOpenVoting } from "@quiz/shared";
import { broadcastState } from "../../lib/broadcast.js";
import { putSessionState } from "../../lib/sessionState.js";
import { requireInt } from "../../lib/validate.js";

export async function hostOpenVoting(
  apiEndpoint: string,
  message: HostOpenVoting
): Promise<void> {
  const durationSec = requireInt(message.durationSec, { min: 1, max: 600 }, "durationSec");
  await putSessionState(message.sessionId, {
    phase: "VOTING_OPEN",
    votingEndsAt: Date.now() + durationSec * 1000,
  });
  await broadcastState(apiEndpoint, message.sessionId);
}
