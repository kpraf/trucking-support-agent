import { useCallback, useRef, useState } from "react";

import { type ChatReply, sendChat, type ToolCall } from "./api.ts";

export type Message =
  | { id: number; at: number; from: "customer"; text: string }
  | { id: number; at: number; from: "agent"; text: string; calls: ToolCall[]; seconds: number }
  | { id: number; from: "error"; retry: string };

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [handedOff, setHandedOff] = useState(false);
  const conversation = useRef<string | null>(null);
  const nextId = useRef(1);
  const chatNumber = useRef(0); // a reply that arrives after "New chat" is dropped
  const sending = useRef(false);

  const deliver = useCallback(async (text: string) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    const mine = chatNumber.current;
    const add = (m: Message) => setMessages((all) => [...all, m]);
    let reply: ChatReply | null = null;
    try {
      reply = await sendChat(conversation.current, text);
    } catch (e) {
      console.error(e);
    }
    if (mine !== chatNumber.current) return;
    if (reply) {
      conversation.current = reply.conversation_id;
      setHandedOff(reply.handed_off);
      add({
        id: nextId.current++,
        at: Date.now(),
        from: "agent",
        text: reply.reply,
        calls: reply.tool_calls,
        seconds: reply.seconds,
      });
    } else {
      add({ id: nextId.current++, from: "error", retry: text });
    }
    sending.current = false;
    setBusy(false);
  }, []);

  const send = useCallback(
    (text: string) => {
      const message = text.trim();
      if (!message || sending.current) return;
      setMessages((all) => [
        ...all.filter((m) => m.from !== "error"),
        { id: nextId.current++, at: Date.now(), from: "customer", text: message },
      ]);
      void deliver(message);
    },
    [deliver],
  );

  const retry = useCallback(
    (text: string) => {
      setMessages((all) => all.filter((m) => m.from !== "error"));
      void deliver(text);
    },
    [deliver],
  );

  const reset = useCallback(() => {
    chatNumber.current++;
    conversation.current = null;
    sending.current = false;
    setMessages([]);
    setBusy(false);
    setHandedOff(false);
  }, []);

  return { messages, busy, handedOff, send, retry, reset };
}

export type Chat = ReturnType<typeof useChat>;
