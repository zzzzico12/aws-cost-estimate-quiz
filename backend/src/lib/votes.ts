import {
  BatchWriteCommand,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import { ddb, TABLES, TTL_SEC } from "./ddb.js";

export interface VoteItem {
  questionPk: string;
  participantId: string;
  sessionId: string;
  choiceIndex: number;
  displayName: string;
  votedAt: number;
  expiresAt: number;
}

export function questionPk(sessionId: string, questionIndex: number): string {
  return `${sessionId}#${questionIndex}`;
}

export async function putVote(params: {
  sessionId: string;
  questionIndex: number;
  participantId: string;
  displayName: string;
  choiceIndex: number;
}): Promise<void> {
  const item: VoteItem = {
    questionPk: questionPk(params.sessionId, params.questionIndex),
    participantId: params.participantId,
    sessionId: params.sessionId,
    choiceIndex: params.choiceIndex,
    displayName: params.displayName,
    votedAt: Date.now(),
    expiresAt: Math.floor(Date.now() / 1000) + TTL_SEC,
  };
  await ddb.send(new PutCommand({ TableName: TABLES.votes, Item: item }));
}

export async function queryVotesForQuestion(
  sessionId: string,
  questionIndex: number
): Promise<VoteItem[]> {
  const result = await ddb.send(
    new QueryCommand({
      TableName: TABLES.votes,
      KeyConditionExpression: "questionPk = :pk",
      ExpressionAttributeValues: { ":pk": questionPk(sessionId, questionIndex) },
    })
  );
  return (result.Items ?? []) as VoteItem[];
}

export async function deleteAllVotesForSession(sessionId: string): Promise<void> {
  const result = await ddb.send(
    new QueryCommand({
      TableName: TABLES.votes,
      IndexName: "bySession",
      KeyConditionExpression: "sessionId = :sessionId",
      ExpressionAttributeValues: { ":sessionId": sessionId },
    })
  );
  const items = (result.Items ?? []) as VoteItem[];
  await batchDelete(
    items.map((item) => ({ questionPk: item.questionPk, participantId: item.participantId }))
  );
}

async function batchDelete(
  keys: { questionPk: string; participantId: string }[]
): Promise<void> {
  const chunkSize = 25;
  for (let i = 0; i < keys.length; i += chunkSize) {
    const chunk = keys.slice(i, i + chunkSize);
    if (chunk.length === 0) continue;
    await ddb.send(
      new BatchWriteCommand({
        RequestItems: {
          [TABLES.votes]: chunk.map((key) => ({ DeleteRequest: { Key: key } })),
        },
      })
    );
  }
}
