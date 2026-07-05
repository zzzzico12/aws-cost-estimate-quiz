import { CfnOutput, Stack, StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import { DataTables } from "./constructs/data-tables.js";
import { StaticSiteConstruct } from "./constructs/static-site.js";
import { WebSocketApiConstruct } from "./constructs/websocket-api.js";

export class QuizStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const tables = new DataTables(this, "DataTables");

    const wsApi = new WebSocketApiConstruct(this, "WebSocketApi", { tables });

    const staticSite = new StaticSiteConstruct(this, "StaticSite", {
      wsApiEndpoint: wsApi.stage.url,
    });

    new CfnOutput(this, "WebSocketUrl", { value: wsApi.stage.url });
    new CfnOutput(this, "SiteUrl", {
      value: `https://${staticSite.distribution.distributionDomainName}`,
    });
  }
}
