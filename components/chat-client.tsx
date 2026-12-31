"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { ChatListItem } from "@/app/chat/page";

type Message = {
  role: "user" | "assistant";
  text: string;
};

export default function ChatClient({
  initialChatId,
  chats,
}: {
  initialChatId: string | null;
  chats: ChatListItem[];
}) {
  const router = useRouter();
  const loadedChatIdRef = useRef<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [chatId, setChatId] = useState<string | null>(initialChatId);
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(initialChatId !== null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!initialChatId || loadedChatIdRef.current === initialChatId) return;
    loadedChatIdRef.current = initialChatId;

    let cancelled = false;
    fetch(`/api/chat?chatId=${encodeURIComponent(initialChatId)}`)
      .then(async (response) => {
        if (!response.ok) {
          if (!cancelled) router.replace("/chat");
          return null;
        }
        return (await response.json()) as { messages?: Message[] };
      })
      .then((data) => {
        if (!cancelled && data?.messages) {
          setChatId(initialChatId);
          setMessages(data.messages);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not load the saved conversation.");
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialChatId, router]);

  function startNewChat() {
    loadedChatIdRef.current = null;
    setMessages([]);
    setChatId(null);
    setError("");
    setInput("");
    setLoadingHistory(false);
    router.replace("/chat");
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();
    if (!message || loading) return;

    setError("");
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: message }]);
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, chatId: chatId ?? undefined }),
      });

      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const msg =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Something went wrong. Please try again.";
        setError(msg);
        return;
      }

      const data = body as { chatId?: string; reply?: string };
      if (typeof data.chatId === "string" && data.chatId !== chatId) {
        loadedChatIdRef.current = data.chatId;
        setChatId(data.chatId);
        router.replace(`/chat?chatId=${encodeURIComponent(data.chatId)}`);
      }
      if (typeof data.reply === "string") {
        setMessages((prev) => [...prev, { role: "assistant", text: data.reply! }]);
      }
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">AI Chat</h1>
        <div className="flex gap-4 text-sm">
          <button type="button" onClick={startNewChat} className="underline">
            New chat
          </button>
          <a href="/dashboard" className="underline">
            Dashboard
          </a>
        </div>
      </div>

      {chats.length > 0 && (
        <div className="rounded border p-3">
          <p className="mb-2 text-xs font-semibold text-gray-600">Your chats</p>
          <ul className="space-y-1 text-sm">
            {chats.map((item) => (
              <li key={item.id}>
                <a
                  href={`/chat?chatId=${encodeURIComponent(item.id)}`}
                  className={`block truncate rounded px-2 py-1 ${
                    item.id === chatId ? "bg-gray-200 font-semibold" : "hover:bg-gray-100"
                  }`}
                >
                  {item.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="min-h-[50vh] space-y-3 rounded border bg-white p-4">
        {loadingHistory ? (
          <p className="text-sm text-gray-500">Loading conversation...</p>
        ) : messages.length === 0 ? (
          <p className="text-gray-500">Ask something to start the conversation.</p>
        ) : (
          messages.map((msg, index) => (
            <div
              key={index}
              className={`max-w-[85%] rounded p-3 ${
                msg.role === "user"
                  ? "ml-auto bg-black text-white"
                  : "bg-gray-100 text-gray-900"
              }`}
            >
              <p className="mb-1 text-xs font-semibold opacity-70">
                {msg.role === "user" ? "You" : "Assistant"}
              </p>
              <p className="whitespace-pre-wrap">{msg.text}</p>
            </div>
          ))
        )}
        {loading && <p className="text-sm text-gray-500">Thinking...</p>}
      </div>

      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          aria-label="Message"
          className="flex-1 rounded border p-2"
          disabled={loading || loadingHistory}
        />
        <button
          type="submit"
          disabled={loading || loadingHistory || !input.trim()}
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-60"
        >
          Send
        </button>
      </form>
    </div>
  );
}
