import { queryVotesForQuestion } from "./votes.js";

export interface TallyResult {
  tally: Record<string, number>;
  totalVotes: number;
}

export async function computeTally(
  sessionId: string,
  questionIndex: number
): Promise<TallyResult> {
  if (questionIndex < 0) {
    return { tally: {}, totalVotes: 0 };
  }
  const votes = await queryVotesForQuestion(sessionId, questionIndex);
  const tally: Record<string, number> = {};
  for (const vote of votes) {
    const key = String(vote.choiceIndex);
    tally[key] = (tally[key] ?? 0) + 1;
  }
  return { tally, totalVotes: votes.length };
}
