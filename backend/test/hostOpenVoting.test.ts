import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { ddb } from "../src/lib/ddb.js";
import { hostOpenVoting } from "../src/handlers/actions/hostOpenVoting.js";

const ddbMock = mockClient(ddb);

beforeEach(() => {
  ddbMock.reset();
  ddbMock.on(GetCommand).resolves({ Item: undefined });
  ddbMock.on(QueryCommand).resolves({ Items: [] });
});

describe("hostOpenVoting", () => {
  it("sets phase to VOTING_OPEN and computes votingEndsAt from durationSec", async () => {
    const before = Date.now();

    await hostOpenVoting("https://example.com/prod", {
      action: "host:openVoting",
      sessionId: "session-abc",
      durationSec: 15,
    });

    const sessionStatePut = ddbMock
      .commandCalls(PutCommand)
      .find((call) => call.args[0].input.TableName === "SessionState");

    expect(sessionStatePut).toBeDefined();
    const item = sessionStatePut!.args[0].input.Item as {
      phase: string;
      votingEndsAt: number;
    };
    expect(item.phase).toBe("VOTING_OPEN");
    expect(item.votingEndsAt).toBeGreaterThanOrEqual(before + 15000);
  });
});
