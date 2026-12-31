import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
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
  await io();
  const session = await auth();
  if (!session) redirect("/login");
  const config = getFirebaseWebConfig();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-2">Email: {session.user.email ?? "Not set"}</p>
      <p>Role: {session.user.role}</p>
      <a href="/chat" className="mt-4 inline-block bg-black p-2 text-white">
        Open AI Chat
      </a>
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
