import type { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";
import type { ClientMessage, Role } from "@quiz/shared";
import { sendErrorToConnection } from "../lib/broadcast.js";
import { getConnection } from "../lib/connections.js";
import { hostSetQuestion } from "./actions/hostSetQuestion.js";
import { hostOpenVoting } from "./actions/hostOpenVoting.js";
import { hostCloseVoting } from "./actions/hostCloseVoting.js";
import { hostShowResults } from "./actions/hostShowResults.js";
import { hostRevealAnswer } from "./actions/hostRevealAnswer.js";
import { hostResetSession } from "./actions/hostResetSession.js";
import { viewerVote } from "./actions/viewerVote.js";
import { clientSync } from "./actions/clientSync.js";
import { hostGetQrCode } from "./actions/hostGetQrCode.js";
import { ValidationError } from "../lib/validate.js";

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const connectionId = event.requestContext.connectionId;
  const apiEndpoint = `https://${event.requestContext.domainName}/${event.requestContext.stage}`;

  // A connectionId may only act on the session it registered for at
  // $connect time, and host:* actions additionally require the connection
  // to have been registered with role=host (which itself required the
  // session's secret hostToken to establish — see connect.ts). Without this,
  // any connected client could send a "host:*" message body directly and
  // control someone else's live quiz, since session IDs are public.
  async function authorize(sessionId: string, requiredRole?: Role): Promise<boolean> {
    const connection = await getConnection(connectionId);
    const ok = !!connection && connection.sessionId === sessionId && (!requiredRole || connection.role === requiredRole);
    if (!ok) {
      await sendErrorToConnection(apiEndpoint, connectionId, "forbidden").catch(() => {});
    }
    return ok;
  }

  try {
    const message = JSON.parse(event.body ?? "{}") as ClientMessage;

    switch (message.action) {
      case "host:setQuestion":
        if (!(await authorize(message.sessionId, "host"))) break;
        await hostSetQuestion(apiEndpoint, message);
        break;
      case "host:openVoting":
        if (!(await authorize(message.sessionId, "host"))) break;
        await hostOpenVoting(apiEndpoint, message);
        break;
      case "host:closeVoting":
        if (!(await authorize(message.sessionId, "host"))) break;
        await hostCloseVoting(apiEndpoint, message);
        break;
      case "host:showResults":
        if (!(await authorize(message.sessionId, "host"))) break;
        await hostShowResults(apiEndpoint, message);
        break;
      case "host:revealAnswer":
        if (!(await authorize(message.sessionId, "host"))) break;
        await hostRevealAnswer(apiEndpoint, message);
        break;
      case "host:resetSession":
        if (!(await authorize(message.sessionId, "host"))) break;
        await hostResetSession(apiEndpoint, message);
        break;
      case "host:getQrCode":
        if (!(await authorize(message.sessionId, "host"))) break;
        await hostGetQrCode(apiEndpoint, connectionId, message);
        break;
      case "viewer:vote":
        if (!(await authorize(message.sessionId))) break;
        await viewerVote(apiEndpoint, connectionId, message);
        break;
      case "client:sync":
        if (!(await authorize(message.sessionId))) break;
        await clientSync(apiEndpoint, message);
        break;
      default:
        await sendErrorToConnection(apiEndpoint, connectionId, "unknown action");
    }
  } catch (error) {
    const message = error instanceof ValidationError ? error.message : "internal error";
    if (!(error instanceof ValidationError)) {
      console.error("router error", error);
    }
    await sendErrorToConnection(apiEndpoint, connectionId, message).catch(() => {});
  }

  return { statusCode: 200, body: "" };
};
