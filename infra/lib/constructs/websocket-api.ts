import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { Duration, Stack } from "aws-cdk-lib";
import { WebSocketApi, WebSocketStage } from "aws-cdk-lib/aws-apigatewayv2";
import { WebSocketLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import type { Table } from "aws-cdk-lib/aws-dynamodb";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction, OutputFormat } from "aws-cdk-lib/aws-lambda-nodejs";
import { Construct } from "constructs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_HANDLERS_DIR = path.join(__dirname, "..", "..", "..", "backend", "src", "handlers");

export interface WebSocketApiConstructProps {
  tables: {
    connections: Table;
    sessionState: Table;
    votes: Table;
    scores: Table;
  };
}

export class WebSocketApiConstruct extends Construct {
  readonly api: WebSocketApi;
  readonly stage: WebSocketStage;

  constructor(scope: Construct, id: string, props: WebSocketApiConstructProps) {
    super(scope, id);

    const { tables } = props;
    const commonEnv = {
      CONNECTIONS_TABLE: tables.connections.tableName,
      SESSION_STATE_TABLE: tables.sessionState.tableName,
      VOTES_TABLE: tables.votes.tableName,
      SCORES_TABLE: tables.scores.tableName,
    };

    const makeFn = (id: string, entryFile: string) =>
      new NodejsFunction(this, id, {
        entry: path.join(BACKEND_HANDLERS_DIR, entryFile),
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.seconds(10),
        memorySize: 256,
        environment: commonEnv,
        bundling: {
          format: OutputFormat.ESM,
          target: "node20",
          mainFields: ["module", "main"],
          banner:
            "import { createRequire } from 'module'; const require = createRequire(import.meta.url);",
        },
      });

    const connectFn = makeFn("ConnectFn", "connect.ts");
    const disconnectFn = makeFn("DisconnectFn", "disconnect.ts");
    const routerFn = makeFn("RouterFn", "router.ts");

    for (const fn of [connectFn, disconnectFn, routerFn]) {
      tables.connections.grantReadWriteData(fn);
      tables.sessionState.grantReadWriteData(fn);
      tables.votes.grantReadWriteData(fn);
      tables.scores.grantReadWriteData(fn);
    }

    this.api = new WebSocketApi(this, "Api", {
      connectRouteOptions: {
        integration: new WebSocketLambdaIntegration("ConnectIntegration", connectFn),
      },
      disconnectRouteOptions: {
        integration: new WebSocketLambdaIntegration("DisconnectIntegration", disconnectFn),
      },
      defaultRouteOptions: {
        integration: new WebSocketLambdaIntegration("DefaultIntegration", routerFn),
      },
    });

    this.stage = new WebSocketStage(this, "Stage", {
      webSocketApi: this.api,
      stageName: "prod",
      autoDeploy: true,
    });

    const manageConnectionsPolicy = new PolicyStatement({
      actions: ["execute-api:ManageConnections"],
      resources: [
        Stack.of(this).formatArn({
          service: "execute-api",
          resource: this.api.apiId,
          resourceName: `${this.stage.stageName}/POST/@connections/*`,
        }),
      ],
    });

    connectFn.addToRolePolicy(manageConnectionsPolicy);
    routerFn.addToRolePolicy(manageConnectionsPolicy);
  }
}
