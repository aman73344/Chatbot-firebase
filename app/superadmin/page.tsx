import { Suspense } from "react";
import { requireRole } from "@/lib/guard";

export default function SuperadminPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-2xl p-8">Loading superadmin...</main>}>
      <SuperadminContent />
    </Suspense>
  );
}

async function SuperadminContent() {
  const session = await requireRole("superadmin");
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">Admin</h1>
      <p className="mt-2">
        Welcome {session.user.email} ({session.user.role})
      </p>
      <p>User management will live here.</p>
    </main>
  );
}
