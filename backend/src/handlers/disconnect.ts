import type { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";
import { deleteConnection } from "../lib/connections.js";

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  await deleteConnection(event.requestContext.connectionId).catch(() => {});
  return { statusCode: 200, body: "" };
};
