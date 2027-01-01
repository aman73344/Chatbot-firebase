import { Suspense } from "react";
import { requireUser } from "@/lib/guard";
import { getAdminDb } from "@/lib/firebase-admin";
import ChatClient from "@/components/chat-client";

export type ChatListItem = { id: string; title: string };

export default function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ chatId?: string }>;
}) {
  return (
    <Suspense
      fallback={<main className="mx-auto max-w-2xl p-8">Loading chat...</main>}
    >
      <ChatContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ChatContent({
  searchParams,
}: {
  searchParams: Promise<{ chatId?: string }>;
}) {
  const session = await requireUser();
  const [{ chatId }, snap] = await Promise.all([
    searchParams,
    getAdminDb()
      .collection("chats")
      .where("ownerId", "==", session.user.id)
      .limit(50)
      .get(),
  ]);

  const chats: ChatListItem[] = snap.docs
    .map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        title: typeof data.title === "string" && data.title ? data.title : "Untitled chat",
        updatedAt:
          typeof data.updatedAt?.toMillis === "function"
            ? data.updatedAt.toMillis()
            : 0,
      };
    })
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 20)
    .map(({ id, title }) => ({ id, title }));

  const activeChatId = typeof chatId === "string" && chatId ? chatId : null;
  return (
    <main>
      <ChatClient
        key={activeChatId ?? "new"}
        initialChatId={activeChatId}
        chats={chats}
      />
    </main>
  );
}
