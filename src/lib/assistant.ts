/**
 * The shopping assistant's data, shared by the widget (components/assistant) and the same-origin proxy
 * (app/api/assistant). Contract: forever-backend/docs/AI_ASSISTANT.md.
 *
 * The chat is named by a token the API issues, kept in localStorage and sent as the X-Chat-Session header; it
 * names a chat, it is not a login.
 */

import { API_URL } from "./auth-api";
import { asArray, asNumber, asRecord, asString } from "./json";

export type AssistantPath = "/status" | "/session" | "/chat";

/**
 * Where the widget sends an assistant call. Signed-in shoppers go through this site's /api/assistant routes,
 * which add their login token from the httpOnly cookie. Guests call the API directly (it allows this site's
 * origin), because the API limits guests per IP and through the proxy every guest would share this server's.
 */
export function assistantUrl(path: AssistantPath, signedIn: boolean): string {
  return signedIn && path !== "/status" ? `/api/assistant${path}` : `${API_URL}/api/v1/assistant${path}`;
}

/** Header naming the chat (the API's SESSION_HEADER). */
export const CHAT_SESSION_HEADER = "x-chat-session";

/** localStorage key for the chat token. */
export const CHAT_TOKEN_KEY = "urbix_chat";

/** The API's longest message (assistantConfig.maxMessageLength). */
export const MAX_MESSAGE_LENGTH = 1000;

/** Error codes that mean "this chat can't be used: drop the token and start a new one". */
export const RESTART_CODES = new Set(["session_missing", "session_expired", "session_forbidden"]);

/* ---------------------------------------------------------------- shapes */

/** A product card under a reply, priced by the API for the option it picked. */
export type ChatProduct = {
  id: string;
  name: string;
  brand: string | null;
  /** The pack or flavour the assistant picked, as a cart label; null means the product's default. */
  option: string | null;
  /** The cart label to add: `option`, else the product's default (mirrors the API's defaultOption). */
  cartLabel: string;
  price: number;
  mrp: number | null;
  image: string | null;
  inStock: boolean;
  rating: number;
  ratingCount: number;
};

/** A suggested cart line. Nothing is added until the shopper taps it. */
export type CartAction = {
  productId: string;
  option: string;
  quantity: number;
  name: string;
  /** Unit price when suggested; missing on actions loaded from history. */
  price: number | null;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  products: ChatProduct[];
  actions: CartAction[];
  /** The reply stopped early (closed, stopped or failed). */
  incomplete?: boolean;
  /** Why it stopped, in words for the shopper. */
  error?: string;
};

export type AssistantEvent =
  | { type: "text"; delta: string }
  | { type: "status"; label: string }
  | { type: "products"; items: ChatProduct[] }
  | { type: "action"; action: CartAction }
  | { type: "done"; messageId: string | null }
  | { type: "error"; message: string; code: string | null };

/* --------------------------------------------------------------- parsing */

/** The cart label the API prices a card at when no option was picked (its tools.ts defaultOption). */
function defaultCartLabel(p: Record<string, unknown>): string {
  const variants = asArray(p.variants)
    .map(asRecord)
    .filter((v): v is Record<string, unknown> => {
      const status = asString(v?.status);
      return Boolean(v && asString(v.label) && (status === null || status === "active"));
    });
  const pick = variants.find((v) => v.isDefault === true) ?? variants[0];
  if (pick) return asString(pick.label)!;

  const attributes = asArray(p.attributes).map(asRecord).filter((a) => a !== null);
  if (attributes.length > 0) return attributes.map((a) => asString(asArray(a.values)[0]) ?? "").join(" / ");
  return asString(asArray(p.sizes)[0]) ?? "Standard";
}

/** A card from the API ({ product, option, price, mrp, image, inStock }); null when unusable. */
export function parseChatProduct(raw: unknown): ChatProduct | null {
  const card = asRecord(raw);
  const p = asRecord(card?.product);
  const id = asString(p?._id) ?? asString(p?.id);
  const name = asString(p?.name);
  const price = asNumber(card?.price);
  if (!card || !p || !id || !name || price === null) return null;

  const option = asString(card.option);
  const brandAttribute = asArray(p.attributes)
    .map(asRecord)
    .find((a) => asString(a?.name)?.toLowerCase() === "brand");
  const firstImage = asArray(p.image)[0];
  const mrp = asNumber(card.mrp);

  return {
    id,
    name,
    brand: asString(p.brand) ?? asString(asArray(brandAttribute?.values)[0]),
    option,
    cartLabel: option ?? defaultCartLabel(p),
    price,
    mrp: mrp !== null && mrp > price ? mrp : null,
    image: asString(card.image) ?? asString(firstImage) ?? asString(asRecord(firstImage)?.src),
    inStock: card.inStock === true,
    rating: asNumber(p.ratingAverage) ?? 0,
    ratingCount: asNumber(p.ratingCount) ?? 0,
  };
}

export function parseCartAction(raw: unknown): CartAction | null {
  const a = asRecord(raw);
  const productId = asString(a?.productId);
  const option = asString(a?.option);
  if (!a || !productId || !option || (a.action !== undefined && a.action !== "add_to_cart")) return null;
  const quantity = Math.floor(asNumber(a.quantity) ?? 1);
  return {
    productId,
    option,
    quantity: Math.min(Math.max(quantity, 1), 20),
    name: asString(a.name) ?? "Item",
    price: asNumber(a.price),
  };
}

const products = (raw: unknown) => asArray(raw).map(parseChatProduct).filter((p) => p !== null);
const actions = (raw: unknown) => asArray(raw).map(parseCartAction).filter((a) => a !== null);

/** A message from GET /assistant/session. */
export function parseChatMessage(raw: unknown): ChatMessage | null {
  const m = asRecord(raw);
  const role = m?.role;
  if (!m || (role !== "user" && role !== "assistant")) return null;
  return {
    id: asString(m.id) ?? crypto.randomUUID(),
    role,
    text: typeof m.text === "string" ? m.text : "",
    products: products(m.products),
    actions: actions(m.actions),
    ...(m.incomplete === true && { incomplete: true }),
  };
}

/** One SSE frame's event name and JSON data as an event; null for unknown or malformed frames. */
export function parseEvent(name: string, data: string): AssistantEvent | null {
  let json: Record<string, unknown> | null;
  try {
    json = asRecord(JSON.parse(data));
  } catch {
    return null;
  }
  if (!json) return null;
  switch (name) {
    case "text":
      return typeof json.delta === "string" ? { type: "text", delta: json.delta } : null;
    case "status":
      return { type: "status", label: asString(json.label) ?? "Working on it" };
    case "products":
      return { type: "products", items: products(json.items) };
    case "action": {
      const action = parseCartAction(json);
      return action ? { type: "action", action } : null;
    }
    case "done":
      return { type: "done", messageId: asString(json.messageId) };
    case "error":
      return {
        type: "error",
        message: asString(json.message) ?? "Sorry, something went wrong. Please try again.",
        code: asString(json.code),
      };
    default:
      return null;
  }
}

/**
 * The events in a Server-Sent Events body, as they arrive. Frames are separated by a blank line; each has an
 * `event:` line and one or more `data:` lines.
 */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<AssistantEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  /** A "\r" that ended the last chunk: it may be the first half of a "\r\n" split across two chunks. */
  let carry = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      // `stream: true` keeps a character split across two chunks intact
      let chunk = carry + decoder.decode(value, { stream: true });
      carry = chunk.endsWith("\r") ? "\r" : "";
      if (carry) chunk = chunk.slice(0, -1);
      buffer += chunk.replace(/\r\n?/g, "\n");
      let end: number;
      while ((end = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        let name = "message";
        const data: string[] = [];
        for (const line of frame.split("\n")) {
          if (line.startsWith("event:")) name = line.slice(6).trim();
          else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
        }
        const event = data.length > 0 ? parseEvent(name, data.join("\n")) : null;
        if (event) yield event;
      }
    }
  } finally {
    // Stops the download too when the caller leaves early; harmless once the stream has ended
    await reader.cancel().catch(() => undefined);
  }
}

/** The API envelope's message and machine-readable code (errors[0].code), from an error response. */
export async function readApiError(res: Response): Promise<{ message: string | null; code: string | null }> {
  const json = asRecord(await res.json().catch(() => null));
  return {
    message: asString(json?.message),
    code: asString(asRecord(asArray(json?.errors)[0])?.code),
  };
}
