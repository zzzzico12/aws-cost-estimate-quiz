import type { HostSetQuestion } from "@quiz/shared";
import { broadcastState } from "../../lib/broadcast.js";
import { putSessionState } from "../../lib/sessionState.js";
import { requireInt } from "../../lib/validate.js";

export async function hostSetQuestion(
  apiEndpoint: string,
  message: HostSetQuestion
): Promise<void> {
  const questionIndex = requireInt(message.questionIndex, { min: 0, max: 999 }, "questionIndex");
  await putSessionState(message.sessionId, {
    phase: "DIAGRAM_SHOWN",
    questionIndex,
    correctChoiceIndex: null,
    votingEndsAt: null,
  });
  await broadcastState(apiEndpoint, message.sessionId);
}
