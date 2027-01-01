import { Suspense } from "react";
import { DB } from "@/lib/db";
import { requireRole } from "@/lib/guards";

export default function AdminPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-2xl p-8">Loading admin...</main>}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  const session = await requireRole("admin");
  const chats = await DB.listChats(undefined, 500);
  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-2xl font-bold">Admin</h1>
      <p className="mt-2">
        Welcome {session.user.email} ({session.user.role})
      </p>
      <nav className="mt-4 flex gap-4 text-sm">
        <a href="/chat" className="underline">Open chatbot</a>
        <a href="/dashboard" className="underline">Dashboard</a>
      </nav>
      <h2 className="mt-8 text-xl font-semibold">All chats</h2>
      {chats.length === 0 ? (
        <p className="mt-3 text-gray-600">No chats yet.</p>
      ) : (
        <ul className="mt-3 divide-y rounded border">
          {chats.map((chat) => (
            <li key={chat.id} className="flex items-center justify-between gap-4 p-3">
              <span className="min-w-0">
                <span className="block truncate font-medium">{chat.title || "Untitled chat"}</span>
                <span className="block truncate text-sm text-gray-600">
                  {chat.ownerEmail || "Unknown user"}
                </span>
              </span>
              <a
                href={`/chat?chatId=${encodeURIComponent(chat.id)}`}
                className="shrink-0 underline"
              >
                View
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
