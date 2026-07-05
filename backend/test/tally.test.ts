import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import { ddb } from "../src/lib/ddb.js";
import { computeTally } from "../src/lib/tally.js";

const ddbMock = mockClient(ddb);

beforeEach(() => {
  ddbMock.reset();
});

describe("computeTally", () => {
  it("counts votes per choice index", async () => {
    ddbMock.on(QueryCommand, { TableName: "Votes" }).resolves({
      Items: [
        { choiceIndex: 0, participantId: "p1" },
        { choiceIndex: 1, participantId: "p2" },
        { choiceIndex: 1, participantId: "p3" },
        { choiceIndex: 2, participantId: "p4" },
      ],
    });

    const { tally, totalVotes } = await computeTally("session-abc", 0);

    expect(totalVotes).toBe(4);
    expect(tally).toEqual({ "0": 1, "1": 2, "2": 1 });
  });

  it("returns an empty tally when there is no active question", async () => {
    const { tally, totalVotes } = await computeTally("session-abc", -1);
    expect(tally).toEqual({});
    expect(totalVotes).toBe(0);
  });
});
