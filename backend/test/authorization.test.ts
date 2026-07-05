import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi";
import { ddb } from "../src/lib/ddb.js";
import { handler } from "../src/handlers/router.js";

const ddbMock = mockClient(ddb);
const apiMock = mockClient(ApiGatewayManagementApiClient);

function fakeEvent(connectionId: string, body: unknown) {
  return {
    requestContext: {
      connectionId,
      domainName: "example.com",
      stage: "prod",
    },
    body: JSON.stringify(body),
  } as any;
}

function lastErrorSentTo(connectionId: string): string | undefined {
  const call = apiMock
    .commandCalls(PostToConnectionCommand)
    .reverse()
    .find((c) => c.args[0].input.ConnectionId === connectionId);
  if (!call) return undefined;
  const payload = JSON.parse(Buffer.from(call.args[0].input.Data as Uint8Array).toString());
  return payload.type === "error" ? payload.message : undefined;
}

beforeEach(() => {
  ddbMock.reset();
  apiMock.reset();
  ddbMock.on(QueryCommand).resolves({ Items: [] });
});

describe("router authorization", () => {
  it("rejects a host:* action from a connection registered as viewer", async () => {
    ddbMock.on(GetCommand, { TableName: "Connections" }).resolves({
      Item: {
        connectionId: "conn-viewer",
        sessionId: "session-a",
        role: "viewer",
        participantId: "p1",
        displayName: "たろう",
      },
    });

    await handler(fakeEvent("conn-viewer", { action: "host:resetSession", sessionId: "session-a" }), {} as any, () => {});

    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(0);
    expect(lastErrorSentTo("conn-viewer")).toBe("forbidden");
  });

  it("rejects a host action targeting a different session than the connection belongs to", async () => {
    ddbMock.on(GetCommand, { TableName: "Connections" }).resolves({
      Item: {
        connectionId: "conn-host",
        sessionId: "session-a",
        role: "host",
        participantId: "conn-host",
        displayName: "ゲスト",
      },
    });

    await handler(
      fakeEvent("conn-host", { action: "host:resetSession", sessionId: "session-b" }),
      {} as any,
      () => {}
    );

    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(0);
    expect(lastErrorSentTo("conn-host")).toBe("forbidden");
  });

  it("allows a host:* action from a connection correctly registered as host for that session", async () => {
    ddbMock.on(GetCommand, { TableName: "Connections" }).resolves({
      Item: {
        connectionId: "conn-host",
        sessionId: "session-a",
        role: "host",
        participantId: "conn-host",
        displayName: "ゲスト",
      },
    });
    ddbMock.on(GetCommand, { TableName: "SessionState" }).resolves({ Item: undefined });

    await handler(
      fakeEvent("conn-host", { action: "host:setQuestion", sessionId: "session-a", questionIndex: 0 }),
      {} as any,
      () => {}
    );

    const sessionStatePut = ddbMock
      .commandCalls(PutCommand)
      .find((call) => call.args[0].input.TableName === "SessionState");
    expect(sessionStatePut).toBeDefined();
    expect(lastErrorSentTo("conn-host")).toBeUndefined();
  });

  it("rejects an out-of-range questionIndex with a validation error, not a generic one", async () => {
    ddbMock.on(GetCommand, { TableName: "Connections" }).resolves({
      Item: {
        connectionId: "conn-host",
        sessionId: "session-a",
        role: "host",
        participantId: "conn-host",
        displayName: "ゲスト",
      },
    });

    await handler(
      fakeEvent("conn-host", { action: "host:setQuestion", sessionId: "session-a", questionIndex: -5 }),
      {} as any,
      () => {}
    );

    expect(lastErrorSentTo("conn-host")).toBe("invalid questionIndex");
  });
});
