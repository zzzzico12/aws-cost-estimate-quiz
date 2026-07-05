import type { HostRevealAnswer } from "@quiz/shared";
import { broadcastState } from "../../lib/broadcast.js";
import { getSessionState, putSessionState } from "../../lib/sessionState.js";
import { updateScoresForCorrectVotes } from "../../lib/scores.js";
import { requireInt } from "../../lib/validate.js";

export async function hostRevealAnswer(
  apiEndpoint: string,
  message: HostRevealAnswer
): Promise<void> {
  const correctChoiceIndex = requireInt(message.correctChoiceIndex, { min: 0, max: 9 }, "correctChoiceIndex");
  const current = await getSessionState(message.sessionId);
  const alreadyRevealed = current.phase === "ANSWER_REVEALED";

  if (!alreadyRevealed) {
    await updateScoresForCorrectVotes(message.sessionId, current.questionIndex, correctChoiceIndex);
    await putSessionState(message.sessionId, {
      phase: "ANSWER_REVEALED",
      correctChoiceIndex,
    });
  }

  await broadcastState(apiEndpoint, message.sessionId);
}
