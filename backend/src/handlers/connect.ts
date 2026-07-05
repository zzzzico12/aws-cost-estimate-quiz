import type { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";
import type { Role } from "@quiz/shared";
import { putConnection } from "../lib/connections.js";
import { claimOrVerifyHostToken } from "../lib/sessionState.js";

const MAX_SESSION_ID_LENGTH = 64;
const MAX_TOKEN_LENGTH = 128;
const MAX_PARTICIPANT_ID_LENGTH = 128;
const MAX_DISPLAY_NAME_LENGTH = 30;

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const connectionId = event.requestContext.connectionId;
  const params = event.queryStringParameters ?? {};
  const sessionId = params.session;
  const role = params.role as Role | undefined;
  const participantId = (params.participantId ?? connectionId).slice(0, MAX_PARTICIPANT_ID_LENGTH);
  const displayName = (params.displayName ?? "ゲスト").trim().slice(0, MAX_DISPLAY_NAME_LENGTH) || "ゲスト";

  if (
    !sessionId ||
    sessionId.length > MAX_SESSION_ID_LENGTH ||
    (role !== "host" && role !== "viewer")
  ) {
    return { statusCode: 400, body: "session and role are required" };
  }

  if (role === "host") {
    // Session IDs are public (shown in the viewer QR code), so they cannot
    // double as proof of host identity. The host's browser holds a separate
    // secret token; the first connection for a session claims it, and every
    // later host connection must present the same one.
    const hostToken = params.hostToken;
    if (!hostToken || hostToken.length < 16 || hostToken.length > MAX_TOKEN_LENGTH) {
      return { statusCode: 403, body: "valid hostToken is required for role=host" };
    }
    const authorized = await claimOrVerifyHostToken(sessionId, hostToken);
    if (!authorized) {
      return { statusCode: 403, body: "forbidden" };
    }
  }

  await putConnection({ connectionId, sessionId, role, participantId, displayName });

  // Note: we deliberately do NOT push an initial state message to this
  // connectionId here. API Gateway has not finished registering the
  // connection with its @connections management API while still inside
  // the $connect invocation, so PostToConnection to "self" fails here
  // (observed as GoneException) even though the connection is healthy.
  // The client sends a "client:sync" message right after the socket opens
  // to request its first state snapshot instead (see router.ts).

  return { statusCode: 200, body: "" };
};
