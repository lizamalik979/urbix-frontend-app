import type { NextRequest } from "next/server";
import { MAX_MESSAGE_LENGTH } from "@/lib/assistant";
import { forwardToAssistant } from "@/lib/assistant-proxy";

/**
 * POST /api/assistant/chat { message } → the reply as Server-Sent Events, streamed through from the API as it is
 * written. Signed-in shoppers only come through here (see lib/assistant-proxy.ts).
 */

// A reply can run several tool rounds; the API gives up on one after 2 minutes
export const maxDuration = 120;

/** Generous for { "message": … } at the API's 1000-character limit, even with every character escaped. */
const MAX_BODY_BYTES = MAX_MESSAGE_LENGTH * 8;

export async function POST(request: NextRequest) {
  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) {
    return Response.json(
      { statusCode: 413, success: false, message: `Please keep messages under ${MAX_MESSAGE_LENGTH} characters.` },
      { status: 413 },
    );
  }
  return forwardToAssistant(request, "/chat", { body });
}
