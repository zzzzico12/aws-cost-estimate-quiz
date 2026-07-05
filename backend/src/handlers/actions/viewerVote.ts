import type { ViewerVote } from "@quiz/shared";
import { broadcastState, sendErrorToConnection } from "../../lib/broadcast.js";
import { getSessionState } from "../../lib/sessionState.js";
import { getConnection } from "../../lib/connections.js";
import { putVote } from "../../lib/votes.js";
import { requireInt } from "../../lib/validate.js";

export async function viewerVote(
  apiEndpoint: string,
  connectionId: string,
  message: ViewerVote
): Promise<void> {
  const questionIndex = requireInt(message.questionIndex, { min: 0, max: 999 }, "questionIndex");
  const choiceIndex = requireInt(message.choiceIndex, { min: 0, max: 9 }, "choiceIndex");

  const [state, connection] = await Promise.all([
    getSessionState(message.sessionId),
    getConnection(connectionId),
  ]);

  if (!connection) {
    await sendErrorToConnection(apiEndpoint, connectionId, "connection not registered");
    return;
  }
  if (state.phase !== "VOTING_OPEN" || state.questionIndex !== questionIndex) {
    await sendErrorToConnection(apiEndpoint, connectionId, "voting is not open for this question");
    return;
  }

  await putVote({
    sessionId: message.sessionId,
    questionIndex,
    participantId: connection.participantId,
    displayName: connection.displayName,
    choiceIndex,
  });

  await broadcastState(apiEndpoint, message.sessionId);
}
