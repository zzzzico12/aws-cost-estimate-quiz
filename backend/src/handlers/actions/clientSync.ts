import type { ClientSync } from "@quiz/shared";
import { broadcastState } from "../../lib/broadcast.js";

export async function clientSync(apiEndpoint: string, message: ClientSync): Promise<void> {
  await broadcastState(apiEndpoint, message.sessionId);
}
