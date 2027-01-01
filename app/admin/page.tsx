import { Suspense } from "react";
import { requireRole } from "@/lib/guard";

export default function AdminPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-2xl p-8">Loading admin...</main>}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  const session = await requireRole("admin");
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">Admin</h1>
      <p className="mt-2">
        Welcome {session.user.email} ({session.user.role})
      </p>
      <p>Chat monitoring will live here.</p>
    </main>
  );
}
