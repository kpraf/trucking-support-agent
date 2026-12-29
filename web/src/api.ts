export type ToolCall = {
  name: string;
  args: Record<string, unknown>;
  result: Record<string, unknown> | null;
};

export type ChatReply = {
  conversation_id: string;
  reply: string;
  handed_off: boolean;
  tool_calls: ToolCall[];
  tokens: number;
  seconds: number;
};

export async function sendChat(conversationId: string | null, message: string): Promise<ChatReply> {
  const res = await fetch("/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversation_id: conversationId, message }),
  });
  if (!res.ok) throw new Error(`POST /chat answered ${res.status}`);
  return res.json();
}

/** Whether the Python rule checks are on, or null if the API can't be reached. */
export async function rulesOn(): Promise<boolean | null> {
  try {
    const res = await fetch("/health");
    return res.ok ? Boolean((await res.json()).rules_on) : null;
  } catch {
    return null;
  }
}
