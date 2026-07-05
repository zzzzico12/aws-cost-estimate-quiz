import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import { GetCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import type { Phase } from "@quiz/shared";
import { ddb, TABLES, TTL_SEC } from "./ddb.js";

export interface SessionStateItem {
  sessionId: string;
  phase: Phase;
  questionIndex: number;
  correctChoiceIndex: number | null;
  votingEndsAt: number | null;
  hostToken: string | null;
  updatedAt: number;
  expiresAt: number;
}

const DEFAULT_STATE: Omit<SessionStateItem, "sessionId" | "updatedAt" | "expiresAt"> = {
  phase: "IDLE",
  questionIndex: -1,
  correctChoiceIndex: null,
  votingEndsAt: null,
  hostToken: null,
};

export async function getSessionState(sessionId: string): Promise<SessionStateItem> {
  const result = await ddb.send(
    new GetCommand({ TableName: TABLES.sessionState, Key: { sessionId } })
  );
  if (!result.Item) {
    return {
      sessionId,
      ...DEFAULT_STATE,
      updatedAt: Date.now(),
      expiresAt: Math.floor(Date.now() / 1000) + TTL_SEC,
    };
  }
  return result.Item as SessionStateItem;
}

export async function putSessionState(
  sessionId: string,
  patch: Partial<Omit<SessionStateItem, "sessionId" | "updatedAt" | "expiresAt">>
): Promise<SessionStateItem> {
  const current = await getSessionState(sessionId);
  const next: SessionStateItem = {
    ...current,
    ...patch,
    sessionId,
    updatedAt: Date.now(),
    expiresAt: Math.floor(Date.now() / 1000) + TTL_SEC,
  };
  await ddb.send(new PutCommand({ TableName: TABLES.sessionState, Item: next }));
  return next;
}

export async function resetSessionState(sessionId: string): Promise<SessionStateItem> {
  const current = await getSessionState(sessionId);
  const next: SessionStateItem = {
    sessionId,
    ...DEFAULT_STATE,
    hostToken: current.hostToken,
    updatedAt: Date.now(),
    expiresAt: Math.floor(Date.now() / 1000) + TTL_SEC,
  };
  await ddb.send(new PutCommand({ TableName: TABLES.sessionState, Item: next }));
  return next;
}

/**
 * Atomically claims the host token for a brand-new session, or verifies it
 * against an already-claimed one. Session IDs are shown publicly in the
 * viewer QR code, so without this a session's public ID alone would let
 * anyone connect as "host" and take over the live quiz. The host token is a
 * separate secret only the host's browser holds, generated alongside the
 * session ID and never sent to viewers.
 */
export async function claimOrVerifyHostToken(sessionId: string, hostToken: string): Promise<boolean> {
  const now = Date.now();
  const expiresAt = Math.floor(now / 1000) + TTL_SEC;
  try {
    await ddb.send(
      new UpdateCommand({
        TableName: TABLES.sessionState,
        Key: { sessionId },
        UpdateExpression:
          "SET hostToken = if_not_exists(hostToken, :token), " +
          "phase = if_not_exists(phase, :idle), " +
          "questionIndex = if_not_exists(questionIndex, :negOne), " +
          "correctChoiceIndex = if_not_exists(correctChoiceIndex, :null), " +
          "votingEndsAt = if_not_exists(votingEndsAt, :null), " +
          "updatedAt = :now, expiresAt = :expiresAt",
        ConditionExpression: "attribute_not_exists(hostToken) OR hostToken = :token",
        ExpressionAttributeValues: {
          ":token": hostToken,
          ":idle": "IDLE",
          ":negOne": -1,
          ":null": null,
          ":now": now,
          ":expiresAt": expiresAt,
        },
      })
    );
    return true;
  } catch (error) {
    if (error instanceof ConditionalCheckFailedException) {
      return false;
    }
    throw error;
  }
}
