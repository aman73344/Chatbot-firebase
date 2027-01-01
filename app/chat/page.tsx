import { Suspense } from "react";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { requireUser } from "@/lib/guards";
import { DB } from "@/lib/db";
import ChatClient from "@/components/chat-client";

export type ChatListItem = {
  id: string;
  title: string;
  ownerEmail?: string | null;
  canDelete: boolean;
};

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
  const isStaff = session.user.role !== "user";
  const isSuperadmin = session.user.role === "superadmin";
  const [{ chatId }, chatRows] = await Promise.all([
    searchParams,
    DB.listChats(isStaff ? undefined : session.user.id, isStaff ? 500 : 20),
  ]);

  const activeChatId = typeof chatId === "string" && chatId ? chatId : null;
  const activeChat = activeChatId ? await DB.getChat(activeChatId) : null;
  if (
    activeChatId &&
    (!activeChat ||
      (!isStaff && activeChat.ownerId !== session.user.id))
  ) {
    redirect("/chat");
  }

  const chats: ChatListItem[] = chatRows.map((c) => ({
    id: c.id,
    title: c.title || "Untitled chat",
    ownerEmail: isStaff ? c.ownerEmail ?? null : null,
    canDelete: isSuperadmin || c.ownerId === session.user.id,
  }));

  const canReplyToActiveChat =
    !activeChat || isSuperadmin || activeChat.ownerId === session.user.id;

  return (
    <main>
      <ChatClient
        key={activeChatId ?? "new"}
        initialChatId={activeChatId}
        chats={chats}
        isStaff={isStaff}
        isSuperadmin={isSuperadmin}
        canReplyToActiveChat={canReplyToActiveChat}
      />
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
        className="mx-auto max-w-2xl px-6 pb-6"
      >
        <button type="submit" className="text-sm underline">
          Sign out
        </button>
      </form>
    </main>
  );
}
