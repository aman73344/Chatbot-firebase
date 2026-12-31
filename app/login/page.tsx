import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import GoogleAuthSection from "@/components/google-auth-section";
import { getFirebaseWebConfig } from "@/lib/firebase-web-config";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-sm p-8">Loading...</main>}>
      <LoginContent />
    </Suspense>
  );
}

async function LoginContent() {
  await io();
  const session = await auth();
  if (session) redirect("/chat");

  const config = getFirebaseWebConfig();

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="mb-4 text-2xl font-bold">Login</h1>
      <LoginForm />
      <a href="/signup" className="mt-4 block underline">
        No account? Sign up
      </a>
      {config && <GoogleAuthSection config={config} mode="signin" />}
    </main>
  );
}
