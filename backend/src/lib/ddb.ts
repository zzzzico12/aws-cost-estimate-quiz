import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
export const ddb = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

export const TABLES = {
  connections: process.env.CONNECTIONS_TABLE ?? "",
  sessionState: process.env.SESSION_STATE_TABLE ?? "",
  votes: process.env.VOTES_TABLE ?? "",
  scores: process.env.SCORES_TABLE ?? "",
};

export const SIX_HOURS_SEC = 6 * 60 * 60;
export const TTL_SEC = 24 * 60 * 60;

export function nowEpochSec(): number {
  return Math.floor(Date.now() / 1000);
}
