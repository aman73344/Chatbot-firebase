import { Suspense } from "react";
import { signOut } from "@/auth";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guards";
import GoogleAuthSection from "@/components/google-auth-section";
import { getFirebaseWebConfig } from "@/lib/firebase-web-config";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-2xl p-8">Loading dashboard...</main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const session = await requireUser();
  if (session.user.role === "user") redirect("/chat");
  const config = getFirebaseWebConfig();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-2">Email: {session.user.email ?? "Not set"}</p>
      <p>Role: {session.user.role}</p>
      <a href="/chat" className="mt-4 inline-block bg-black p-2 text-white">
        View chats
      </a>
      {session.user.role === "superadmin" ? (
        <a href="/superadmin" className="ml-3 inline-block border p-2">
          Superadmin controls
        </a>
      ) : (
        <a href="/admin" className="ml-3 inline-block border p-2">
          Admin
        </a>
      )}
      {config && session.user.provider === "google" ? (
        <GoogleAuthSection config={config} mode="signout" />
      ) : (
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <button className="mt-4 bg-black p-2 text-white">Sign out</button>
        </form>
      )}
    </main>
  );
}
