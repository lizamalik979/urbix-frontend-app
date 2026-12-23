"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  assistantUrl,
  CHAT_SESSION_HEADER,
  CHAT_TOKEN_KEY,
  MAX_MESSAGE_LENGTH,
  parseChatMessage,
  readApiError,
  readEvents,
  RESTART_CODES,
  type AssistantPath,
  type ChatMessage,
} from "@/lib/assistant";
import { asArray, asNumber, asRecord, asString } from "@/lib/json";

/**
 * The shopping assistant's chat, for the widget (contract: forever-backend/docs/AI_ASSISTANT.md).
 *
 * - The chat token lives in localStorage, so a chat carries on across pages and visits. A chat is only started
 *   (POST /session) when the first message is sent, so opening and closing the widget costs nothing.
 * - Signing in keeps the chat: the API makes a guest chat the shopper's the next time it is used. Signing out
 *   drops it, as the contract asks, and the next message starts a fresh one.
 * - One reply streams at a time; Stop (or the shopper signing out) aborts it, and the API stops writing it.
 */

/** Why the shopper can't send another message in this chat. */
export type ChatBlock =
  /** A guest has used all their messages in this chat. */
  | "login_required"
  /** The chat belongs to an account that is now signed out. */
  | "session_login_required"
  /** The chat has reached its message limit. */
  | "session_full";

type CallError = { status: number; message: string | null; code: string | null };

const UNREACHABLE = "We can't reach the assistant right now. Check your connection and try again.";
const FAILED = "Sorry, something went wrong. Please try again.";

function readToken(): string | null {
  try {
    return window.localStorage.getItem(CHAT_TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(CHAT_TOKEN_KEY, token);
    else window.localStorage.removeItem(CHAT_TOKEN_KEY);
  } catch {
    // Storage blocked (private mode): the chat still works until the page is closed
  }
}

const newId = () => crypto.randomUUID();

/**
 * @param ready  the shopper's sign-in state is known (the cart's first load has finished)
 * @param signedIn  calls go through this site's proxy when signed in, straight to the API otherwise
 */
export function useAssistant(ready: boolean, signedIn: boolean) {
  /** Whether the assistant is switched on; null until known. */
  const [available, setAvailable] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  /** The stored chat has been loaded (or there is none). */
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  /** What the assistant is doing right now, e.g. "Searching products". */
  const [status, setStatus] = useState<string | null>(null);
  const [messagesLeft, setMessagesLeft] = useState<number | null>(null);
  const [block, setBlock] = useState<ChatBlock | null>(null);
  /** A passing problem, in words for the shopper (rate limit, connection). */
  const [error, setError] = useState<string | null>(null);

  // Read by calls in flight, which must see the latest values rather than those of the render that started them
  const tokenRef = useRef<string | null>(null);
  const signedInRef = useRef(signedIn);
  const abortRef = useRef<AbortController | null>(null);
  const loadingRef = useRef(false);
  /** Bumped whenever the chat is thrown away, so late answers for the old one are ignored. */
  const generation = useRef(0);

  useEffect(() => {
    signedInRef.current = signedIn;
  }, [signedIn]);

  /** An assistant call with the chat token; resolves to the response, or null when the API can't be reached. */
  const call = useCallback(
    (path: AssistantPath, init: { method?: "GET" | "POST"; body?: unknown; signal?: AbortSignal } = {}) => {
      const headers: Record<string, string> = { Accept: path === "/chat" ? "text/event-stream" : "application/json" };
      if (tokenRef.current) headers[CHAT_SESSION_HEADER] = tokenRef.current;
      if (init.body !== undefined) headers["Content-Type"] = "application/json";
      return fetch(assistantUrl(path, signedInRef.current), {
        method: init.method ?? "GET",
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        // The API is on another site; guests need no cookies there, and signed-in calls go through this site
        credentials: "same-origin",
        cache: "no-store",
        signal: init.signal,
      }).catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") throw err;
        return null;
      });
    },
    [],
  );

  const forgetChat = useCallback(() => {
    generation.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    tokenRef.current = null;
    writeToken(null);
    setMessages([]);
    setMessagesLeft(null);
    setBlock(null);
    setError(null);
    setStatus(null);
    setStreaming(false);
  }, []);

  /** Act on an error every call can return. Returns true when it was handled here. */
  const handleCommonError = useCallback(
    (e: CallError): boolean => {
      if (e.status === 503 || e.code === "assistant_unavailable") {
        setAvailable(false);
        return true;
      }
      if (e.code === "session_login_required") {
        setBlock("session_login_required");
        return true;
      }
      return false;
    },
    [],
  );

  // Is the assistant on? The widget stays hidden until it says so
  useEffect(() => {
    let live = true;
    void call("/status")
      .then(async (res) => {
        const available = res?.ok ? asRecord(asRecord(await res.json().catch(() => null))?.data)?.available : false;
        if (live) setAvailable(available === true);
      })
      .catch(() => live && setAvailable(false));
    return () => {
      live = false;
    };
  }, [call]);

  /** Load the stored chat, if there is one. Safe to call again: it only runs once until the chat changes. */
  const load = useCallback(async () => {
    if (loadingRef.current || !ready) return;
    tokenRef.current = readToken();
    if (!tokenRef.current) {
      setLoaded(true);
      return;
    }
    loadingRef.current = true;
    setLoading(true);
    const gen = generation.current;
    try {
      const res = await call("/session");
      if (gen !== generation.current) return;
      if (!res) {
        setError(UNREACHABLE);
        return;
      }
      if (!res.ok) {
        const e = { status: res.status, ...(await readApiError(res)) };
        if (e.code && RESTART_CODES.has(e.code)) {
          // Expired or not this shopper's: the next message starts a new chat
          forgetChat();
          setLoaded(true);
        } else if (handleCommonError(e)) {
          setLoaded(true);
        } else {
          setError(e.message ?? FAILED);
        }
        return;
      }
      const data = asRecord(asRecord(await res.json().catch(() => null))?.data);
      setMessages(asArray(data?.messages).map(parseChatMessage).filter((m) => m !== null));
      setMessagesLeft(asNumber(data?.messagesLeft));
      setBlock(null);
      setError(null);
      setLoaded(true);
    } catch {
      setError(FAILED);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [call, forgetChat, handleCommonError, ready]);

  /** The chat token, starting a chat when there is none. Null (with the reason shown) when that failed. */
  const ensureSession = useCallback(async (): Promise<string | null> => {
    if (tokenRef.current) return tokenRef.current;
    const res = await call("/session", { method: "POST", body: {} });
    if (!res) {
      setError(UNREACHABLE);
      return null;
    }
    if (!res.ok) {
      const e = { status: res.status, ...(await readApiError(res)) };
      if (!handleCommonError(e)) setError(e.message ?? FAILED);
      return null;
    }
    const data = asRecord(asRecord(await res.json().catch(() => null))?.data);
    const token = asString(data?.token);
    if (!token) {
      setError(FAILED);
      return null;
    }
    tokenRef.current = token;
    writeToken(token);
    setMessagesLeft(asNumber(data?.messagesLeft));
    return token;
  }, [call, handleCommonError]);

  /**
   * Send a message and stream the reply into the chat. Resolves to false when it wasn't sent (the reason is
   * shown), so the composer can give the shopper their text back.
   */
  const send = useCallback(
    (input: string): Promise<boolean> => {
      /** One try; a chat that has gone is replaced once and the message sent again. */
      const attempt = async (text: string, retried: boolean): Promise<boolean> => {
        setError(null);
        const gen = generation.current;
        const userMessage: ChatMessage = { id: newId(), role: "user", text, products: [], actions: [] };
        const replyId = newId();
        const reply: ChatMessage = { id: replyId, role: "assistant", text: "", products: [], actions: [] };
        const controller = new AbortController();
        abortRef.current = controller;
        setStreaming(true);
        setStatus(null);
        setMessages((ms) => [...ms, userMessage, reply]);

        const patch = (fn: (m: ChatMessage) => ChatMessage) =>
          gen === generation.current && setMessages((ms) => ms.map((m) => (m.id === replyId ? fn(m) : m)));
        /** Take the message back out: it was never sent. */
        const unsend = () =>
          gen === generation.current &&
          setMessages((ms) => ms.filter((m) => m.id !== userMessage.id && m.id !== replyId));
        let started = false;
        const finish = () => {
          if (abortRef.current === controller) abortRef.current = null;
          if (gen === generation.current) {
            setStreaming(false);
            setStatus(null);
          }
      };

      try {
        if (!(await ensureSession())) {
          unsend();
          return false;
        }
        const res = await call("/chat", { method: "POST", body: { message: text }, signal: controller.signal });
        if (!res) {
          unsend();
          setError(UNREACHABLE);
          return false;
        }

        if (!res.ok || !res.body) {
          unsend();
          const e = { status: res.status, ...(await readApiError(res)) };
          if (e.code && RESTART_CODES.has(e.code) && !retried) {
            // The chat has gone (expired, or another account's): start a new one and send again
            forgetChat();
            return attempt(text, true);
          }
          if (e.code === "login_required") setBlock("login_required");
          else if (e.code === "session_full") setBlock("session_full");
          else if (!handleCommonError(e)) setError(e.message ?? FAILED);
          return false;
        }

        // The API counts the message once its reply has started, even if it is stopped or fails
        started = true;
        let done = false;
        let failed = false;
        for await (const event of readEvents(res.body)) {
          if (gen !== generation.current) break;
          switch (event.type) {
            case "status":
              setStatus(event.label);
              break;
            case "text":
              setStatus(null);
              patch((m) => ({ ...m, text: m.text + event.delta }));
              break;
            case "products":
              patch((m) => ({ ...m, products: [...m.products, ...event.items] }));
              break;
            case "action":
              patch((m) => ({ ...m, actions: [...m.actions, event.action] }));
              break;
            case "error":
              failed = true;
              patch((m) => ({ ...m, incomplete: true, error: event.message }));
              break;
            case "done":
              done = true;
              break;
          }
        }
        if (!done && !failed) {
          patch((m) => ({ ...m, incomplete: true, error: "The reply was cut off. Please try again." }));
        }
        return true;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          // Stopped by the shopper: keep what arrived
          patch((m) => ({ ...m, incomplete: true }));
          return true;
        }
        patch((m) => ({ ...m, incomplete: true, error: "The connection dropped before the reply finished." }));
        return true;
      } finally {
        if (started && gen === generation.current) setMessagesLeft((n) => (n === null ? n : Math.max(0, n - 1)));
        finish();
      }
      };

      const text = input.trim().slice(0, MAX_MESSAGE_LENGTH);
      if (!text || abortRef.current || !ready) return Promise.resolve(false);
      return attempt(text, false);
    },
    [call, ensureSession, forgetChat, handleCommonError, ready],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  /** Throw this chat away; the next message starts a new one. */
  const newChat = useCallback(() => {
    forgetChat();
    setLoaded(true);
  }, [forgetChat]);

  // Sign-in changes: signing out drops the chat (the contract asks for it, and the chat would refuse a guest);
  // signing in keeps it, and reloading it makes it the shopper's and refreshes how many messages are left
  const onSignInChange = useCallback(
    (nowSignedIn: boolean) => {
      if (!nowSignedIn) return newChat();
      setBlock(null);
      if (readToken()) {
        setLoaded(false);
        void load();
      }
    },
    [load, newChat],
  );
  const lastSignedIn = useRef<boolean | null>(null);
  useEffect(() => {
    if (!ready) return;
    const before = lastSignedIn.current;
    lastSignedIn.current = signedIn;
    if (before === null || before === signedIn) return;
    onSignInChange(signedIn);
  }, [ready, signedIn, onSignInChange]);

  // Stop a reply that is still streaming when the widget goes away
  useEffect(() => () => abortRef.current?.abort(), []);

  return {
    available,
    ready,
    signedIn,
    messages,
    loaded,
    loading,
    streaming,
    status,
    messagesLeft,
    // No messages left means the same as the API refusing the next one
    block: block ?? (messagesLeft === 0 ? (signedIn ? "session_full" : "login_required") : null),
    error,
    load,
    send: (text: string) => send(text),
    stop,
    newChat,
    clearError: () => setError(null),
  };
}

export type AssistantChat = ReturnType<typeof useAssistant>;
