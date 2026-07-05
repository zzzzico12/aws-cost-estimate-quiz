import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi";
import { ddb } from "../src/lib/ddb.js";
import { viewerVote } from "../src/handlers/actions/viewerVote.js";

const ddbMock = mockClient(ddb);
const apiMock = mockClient(ApiGatewayManagementApiClient);

const connectionItem = {
  connectionId: "conn-1",
  sessionId: "session-abc",
  role: "viewer" as const,
  participantId: "participant-1",
  displayName: "たろう",
  connectedAt: 0,
  expiresAt: 0,
};

beforeEach(() => {
  ddbMock.reset();
  apiMock.reset();
  ddbMock.on(QueryCommand).resolves({ Items: [] });
  ddbMock.on(GetCommand, { TableName: "Connections" }).resolves({ Item: connectionItem });
});

describe("viewerVote", () => {
  it("stores the vote when voting is open for the current question", async () => {
    ddbMock.on(GetCommand, { TableName: "SessionState" }).resolves({
      Item: {
        sessionId: "session-abc",
        phase: "VOTING_OPEN",
        questionIndex: 2,
        correctChoiceIndex: null,
        votingEndsAt: Date.now() + 10000,
        updatedAt: Date.now(),
        expiresAt: 0,
      },
    });

    await viewerVote("https://example.com/prod", "conn-1", {
      action: "viewer:vote",
      sessionId: "session-abc",
      questionIndex: 2,
      choiceIndex: 1,
    });

    const votePut = ddbMock
      .commandCalls(PutCommand)
      .find((call) => call.args[0].input.TableName === "Votes");
    expect(votePut).toBeDefined();
    const item = votePut!.args[0].input.Item as { participantId: string; choiceIndex: number };
    expect(item.participantId).toBe("participant-1");
    expect(item.choiceIndex).toBe(1);
  });

  it("rejects the vote and sends an error when voting is not open", async () => {
    ddbMock.on(GetCommand, { TableName: "SessionState" }).resolves({
      Item: {
        sessionId: "session-abc",
        phase: "VOTING_CLOSED",
        questionIndex: 2,
        correctChoiceIndex: null,
        votingEndsAt: null,
        updatedAt: Date.now(),
        expiresAt: 0,
      },
    });

    await viewerVote("https://example.com/prod", "conn-1", {
      action: "viewer:vote",
      sessionId: "session-abc",
      questionIndex: 2,
      choiceIndex: 1,
    });

    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(0);
    const errorCall = apiMock.commandCalls(PostToConnectionCommand)[0];
    expect(errorCall).toBeDefined();
    const payload = JSON.parse(Buffer.from(errorCall.args[0].input.Data as Uint8Array).toString());
    expect(payload.type).toBe("error");
  });

  it("rejects the vote when it targets a different question than the current one", async () => {
    ddbMock.on(GetCommand, { TableName: "SessionState" }).resolves({
      Item: {
        sessionId: "session-abc",
        phase: "VOTING_OPEN",
        questionIndex: 3,
        correctChoiceIndex: null,
        votingEndsAt: Date.now() + 10000,
        updatedAt: Date.now(),
        expiresAt: 0,
      },
    });

    await viewerVote("https://example.com/prod", "conn-1", {
      action: "viewer:vote",
      sessionId: "session-abc",
      questionIndex: 2,
      choiceIndex: 1,
    });

    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(0);
  });
});
