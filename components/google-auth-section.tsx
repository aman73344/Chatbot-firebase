"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn as nextAuthSignIn, signOut as nextAuthSignOut } from "next-auth/react";
import {
  signInWithGoogle,
  signOutWithGoogle,
} from "@/lib/firebase-client";
import type { FirebaseWebConfig } from "@/lib/firebase-web-config";

interface GoogleAuthSectionProps {
  config: FirebaseWebConfig;
  mode: "signin" | "signout";
}

export default function GoogleAuthSection({
  config,
  mode,
}: GoogleAuthSectionProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSignIn() {
    setError("");
    setPending(true);
    try {
      const idToken = await signInWithGoogle(config);
      const result = await nextAuthSignIn("firebase", {
        idToken,
        redirect: false,
      });
      if (!result?.ok || result.error) {
        setError("Google sign-in failed. Please try again.");
        return;
      }
      router.push("/chat");
      router.refresh();
    } catch (cause) {
      const code =
        typeof cause === "object" && cause !== null && "code" in cause
          ? String(cause.code)
          : "";
      setError(
        code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request"
          ? "Google sign-in was cancelled."
          : "Could not sign in with Google. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  async function onSignOut() {
    setError("");
    setPending(true);
    try {
      await signOutWithGoogle(config);
      await nextAuthSignOut({ callbackUrl: "/login" });
    } catch {
      setError("Could not sign out of Google. Please try again.");
      setPending(false);
    }
  }

  return (
    <section className="mt-6 border-t pt-5">
      <h2 className="mb-3 text-sm font-semibold text-gray-600">Google</h2>
      <button
        type="button"
        onClick={mode === "signin" ? onSignIn : onSignOut}
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 border p-2 hover:bg-gray-50 disabled:opacity-60"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        {pending
          ? mode === "signin"
            ? "Signing in with Google..."
            : "Signing out of Google..."
          : mode === "signin"
            ? "Continue with Google"
            : "Sign out with Google"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
