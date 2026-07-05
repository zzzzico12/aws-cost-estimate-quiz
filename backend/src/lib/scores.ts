import {
  BatchWriteCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import type { LeaderboardEntry } from "@quiz/shared";
import { ddb, TABLES, TTL_SEC } from "./ddb.js";
import { queryVotesForQuestion } from "./votes.js";

export interface ScoreItem {
  sessionId: string;
  participantId: string;
  displayName: string;
  correctCount: number;
  updatedAt: number;
  expiresAt: number;
}

export async function updateScoresForCorrectVotes(
  sessionId: string,
  questionIndex: number,
  correctChoiceIndex: number
): Promise<void> {
  const votes = await queryVotesForQuestion(sessionId, questionIndex);
  const winners = votes.filter((vote) => vote.choiceIndex === correctChoiceIndex);
  for (const vote of winners) {
    await ddb.send(
      new UpdateCommand({
        TableName: TABLES.scores,
        Key: { sessionId, participantId: vote.participantId },
        UpdateExpression:
          "ADD correctCount :one SET displayName = :displayName, updatedAt = :now, expiresAt = :expiresAt",
        ExpressionAttributeValues: {
          ":one": 1,
          ":displayName": vote.displayName,
          ":now": Date.now(),
          ":expiresAt": Math.floor(Date.now() / 1000) + TTL_SEC,
        },
      })
    );
  }
}

export async function getLeaderboard(
  sessionId: string,
  limit = 5
): Promise<LeaderboardEntry[]> {
  const result = await ddb.send(
    new QueryCommand({
      TableName: TABLES.scores,
      KeyConditionExpression: "sessionId = :sessionId",
      ExpressionAttributeValues: { ":sessionId": sessionId },
    })
  );
  const items = (result.Items ?? []) as ScoreItem[];
  return items
    .sort((a, b) => b.correctCount - a.correctCount)
    .slice(0, limit)
    .map((item) => ({ displayName: item.displayName, correctCount: item.correctCount }));
}

export async function clearScoresForSession(sessionId: string): Promise<void> {
  const result = await ddb.send(
    new QueryCommand({
      TableName: TABLES.scores,
      KeyConditionExpression: "sessionId = :sessionId",
      ExpressionAttributeValues: { ":sessionId": sessionId },
    })
  );
  const items = (result.Items ?? []) as ScoreItem[];
  const chunkSize = 25;
  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    if (chunk.length === 0) continue;
    await ddb.send(
      new BatchWriteCommand({
        RequestItems: {
          [TABLES.scores]: chunk.map((item) => ({
            DeleteRequest: {
              Key: { sessionId: item.sessionId, participantId: item.participantId },
            },
          })),
        },
      })
    );
  }
}
