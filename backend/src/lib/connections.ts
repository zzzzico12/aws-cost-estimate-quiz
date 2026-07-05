import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import type { Role } from "@quiz/shared";
import { ddb, TABLES, SIX_HOURS_SEC } from "./ddb.js";

export interface ConnectionItem {
  connectionId: string;
  sessionId: string;
  role: Role;
  participantId: string;
  displayName: string;
  connectedAt: number;
  expiresAt: number;
}

export async function putConnection(item: {
  connectionId: string;
  sessionId: string;
  role: Role;
  participantId: string;
  displayName: string;
}): Promise<void> {
  const record: ConnectionItem = {
    ...item,
    connectedAt: Date.now(),
    expiresAt: Math.floor(Date.now() / 1000) + SIX_HOURS_SEC,
  };
  await ddb.send(new PutCommand({ TableName: TABLES.connections, Item: record }));
}

export async function deleteConnection(connectionId: string): Promise<void> {
  await ddb.send(
    new DeleteCommand({ TableName: TABLES.connections, Key: { connectionId } })
  );
}

export async function getConnection(
  connectionId: string
): Promise<ConnectionItem | undefined> {
  const result = await ddb.send(
    new GetCommand({ TableName: TABLES.connections, Key: { connectionId } })
  );
  return result.Item as ConnectionItem | undefined;
}

export async function listConnectionsForSession(
  sessionId: string
): Promise<ConnectionItem[]> {
  const result = await ddb.send(
    new QueryCommand({
      TableName: TABLES.connections,
      IndexName: "bySession",
      KeyConditionExpression: "sessionId = :sessionId",
      ExpressionAttributeValues: { ":sessionId": sessionId },
    })
  );
  return (result.Items ?? []) as ConnectionItem[];
}
