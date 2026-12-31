"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function SignupForm() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "");
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const message =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Signup failed. Please try again.";
        setError(message);
        return;
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (!result?.ok || result.error) {
        setError("Account created, but sign-in failed. Please log in.");
        return;
      }

      router.push("/chat");
    } catch {
      setError("Could not reach the server. Please try again.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input
        name="name"
        placeholder="Name"
        aria-label="Name"
        className="w-full border p-2"
      />
      <input
        name="email"
        type="email"
        required
        placeholder="Email"
        aria-label="Email"
        className="w-full border p-2"
      />
      <input
        name="password"
        type="password"
        required
        minLength={6}
        placeholder="Password"
        aria-label="Password"
        className="w-full border p-2"
      />
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <button className="w-full bg-black p-2 text-white">Sign up</button>
    </form>
  );
}
