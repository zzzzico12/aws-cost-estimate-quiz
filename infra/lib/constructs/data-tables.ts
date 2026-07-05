import { RemovalPolicy } from "aws-cdk-lib";
import { AttributeType, BillingMode, Table } from "aws-cdk-lib/aws-dynamodb";
import { Construct } from "constructs";

export class DataTables extends Construct {
  readonly connections: Table;
  readonly sessionState: Table;
  readonly votes: Table;
  readonly scores: Table;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.connections = new Table(this, "Connections", {
      partitionKey: { name: "connectionId", type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "expiresAt",
      removalPolicy: RemovalPolicy.DESTROY,
    });
    this.connections.addGlobalSecondaryIndex({
      indexName: "bySession",
      partitionKey: { name: "sessionId", type: AttributeType.STRING },
    });

    this.sessionState = new Table(this, "SessionState", {
      partitionKey: { name: "sessionId", type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "expiresAt",
      removalPolicy: RemovalPolicy.DESTROY,
    });

    this.votes = new Table(this, "Votes", {
      partitionKey: { name: "questionPk", type: AttributeType.STRING },
      sortKey: { name: "participantId", type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "expiresAt",
      removalPolicy: RemovalPolicy.DESTROY,
    });
    this.votes.addGlobalSecondaryIndex({
      indexName: "bySession",
      partitionKey: { name: "sessionId", type: AttributeType.STRING },
    });

    this.scores = new Table(this, "Scores", {
      partitionKey: { name: "sessionId", type: AttributeType.STRING },
      sortKey: { name: "participantId", type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "expiresAt",
      removalPolicy: RemovalPolicy.DESTROY,
    });
  }
}
