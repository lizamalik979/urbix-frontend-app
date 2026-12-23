import { connection, type NextRequest } from "next/server";
import { forwardToAssistant } from "@/lib/assistant-proxy";

/**
 * Signed-in shoppers' chat session (see lib/assistant-proxy.ts):
 *   POST /api/assistant/session   start a chat → { sessionId, token, messagesLeft }
 *   GET  /api/assistant/session   the chat named by X-Chat-Session, with its product cards; a guest chat
 *                                 opened here becomes the shopper's
 */
export async function GET(request: NextRequest) {
  // Per shopper and per chat: never prerendered or cached
  await connection();
  return forwardToAssistant(request, "/session");
}

export async function POST(request: NextRequest) {
  return forwardToAssistant(request, "/session", { body: "{}" });
}
