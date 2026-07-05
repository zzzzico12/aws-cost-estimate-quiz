import {
  ApiGatewayManagementApiClient,
  GoneException,
  PostToConnectionCommand,
} from "@aws-sdk/client-apigatewaymanagementapi";
import type { Role, StateMessage } from "@quiz/shared";
import { listConnectionsForSession, deleteConnection, type ConnectionItem } from "./connections.js";
import { getSessionState, type SessionStateItem } from "./sessionState.js";
import { computeTally } from "./tally.js";
import { getLeaderboard } from "./scores.js";

function buildStateMessage(
  state: SessionStateItem,
  role: Role,
  tally: Record<string, number>,
  totalVotes: number,
  viewerCount: number,
  leaderboard: StateMessage["leaderboard"]
): StateMessage {
  // The per-choice breakdown is a spoiler, so it stays hidden from
  // EVERYONE — including the host, whose screen is usually projected for
  // the whole room to see — until the host deliberately reveals it via
  // "投票結果" (or the answer is revealed outright). The host still gets a
  // running total vote count throughout, since a plain count doesn't leak
  // which choice is winning.
  const resultsVisible = state.phase === "RESULTS_SHOWN" || state.phase === "ANSWER_REVEALED";
  return {
    type: "state",
    sessionId: state.sessionId,
    phase: state.phase,
    questionIndex: state.questionIndex,
    correctChoiceIndex: state.correctChoiceIndex,
    tally: resultsVisible ? tally : null,
    totalVotes: role === "host" || resultsVisible ? totalVotes : null,
    viewerCount: role === "host" ? viewerCount : null,
    votingEndsAt: state.votingEndsAt,
    leaderboard,
  };
}

export async function sendToConnection(
  client: ApiGatewayManagementApiClient,
  connectionId: string,
  message: unknown
): Promise<void> {
  try {
    await client.send(
      new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: Buffer.from(JSON.stringify(message)),
      })
    );
  } catch (error) {
    if (error instanceof GoneException) {
      await deleteConnection(connectionId);
      return;
    }
    throw error;
  }
}

export async function broadcastState(apiEndpoint: string, sessionId: string): Promise<void> {
  const client = new ApiGatewayManagementApiClient({ endpoint: apiEndpoint });
  const state = await getSessionState(sessionId);
  const [{ tally, totalVotes }, leaderboard, connections] = await Promise.all([
    computeTally(sessionId, state.questionIndex),
    getLeaderboard(sessionId),
    listConnectionsForSession(sessionId),
  ]);
  const viewerCount = connections.filter((connection: ConnectionItem) => connection.role === "viewer").length;

  await Promise.all(
    connections.map((connection: ConnectionItem) => {
      const message = buildStateMessage(
        state,
        connection.role,
        tally,
        totalVotes,
        viewerCount,
        leaderboard
      );
      return sendToConnection(client, connection.connectionId, message);
    })
  );
}

export async function sendErrorToConnection(
  apiEndpoint: string,
  connectionId: string,
  message: string
): Promise<void> {
  const client = new ApiGatewayManagementApiClient({ endpoint: apiEndpoint });
  await sendToConnection(client, connectionId, { type: "error", message });
}
