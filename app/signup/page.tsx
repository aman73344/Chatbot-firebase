import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import GoogleAuthSection from "@/components/google-auth-section";
import { getFirebaseWebConfig } from "@/lib/firebase-web-config";
import SignupForm from "./signup-form";

export default function SignupPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-sm p-8">Loading...</main>}>
      <SignupContent />
    </Suspense>
  );
}

async function SignupContent() {
  await io();
  const session = await auth();
  if (session) redirect("/chat");

  const config = getFirebaseWebConfig();

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="mb-4 text-2xl font-bold">Create account</h1>
      <SignupForm />
      <a href="/login" className="mt-4 block underline">
        Already have an account? Login
      </a>
      {config && <GoogleAuthSection config={config} mode="signin" />}
    </main>
  );
}
