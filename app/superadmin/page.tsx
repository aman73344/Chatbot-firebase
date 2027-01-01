import { Suspense } from "react";
import { DB } from "@/lib/db";
import { requireRole } from "@/lib/guards";
import { listUserAccess } from "@/lib/users";
import UserAccessForm from "@/components/user-access-form";

export default function SuperadminPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-2xl p-8">Loading superadmin...</main>}>
      <SuperadminContent />
    </Suspense>
  );
}

async function SuperadminContent() {
  const session = await requireRole("superadmin");
  const [users, chats] = await Promise.all([
    listUserAccess(),
    DB.listChats(undefined, 500),
  ]);
  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-2xl font-bold">Superadmin</h1>
      <p className="mt-2">
        Welcome {session.user.email} ({session.user.role})
      </p>
      <nav className="mt-4 flex gap-4 text-sm">
        <a href="/chat" className="underline">Open chatbot</a>
        <a href="/admin" className="underline">Admin view</a>
        <a href="/dashboard" className="underline">Dashboard</a>
      </nav>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">All chats ({chats.length})</h2>
        <a href="/chat" className="mt-2 inline-block underline">View chats</a>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">User access</h2>
        {users.length === 0 ? (
          <p className="mt-3 text-gray-600">No users found.</p>
        ) : (
          <ul className="mt-3 divide-y rounded border">
            {users.map((user) => (
              <li key={user.id} className="flex items-center justify-between gap-4 p-3">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{user.email}</span>
                  <span className="block text-sm text-gray-600">
                    {user.status}
                    {user.id === session.user.id ? " · you" : ""}
                  </span>
                </span>
                <UserAccessForm user={user} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
