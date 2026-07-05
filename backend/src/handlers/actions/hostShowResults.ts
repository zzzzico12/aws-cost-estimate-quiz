import type { HostShowResults } from "@quiz/shared";
import { broadcastState } from "../../lib/broadcast.js";
import { putSessionState } from "../../lib/sessionState.js";

export async function hostShowResults(
  apiEndpoint: string,
  message: HostShowResults
): Promise<void> {
  await putSessionState(message.sessionId, {
    phase: "RESULTS_SHOWN",
  });
  await broadcastState(apiEndpoint, message.sessionId);
}
