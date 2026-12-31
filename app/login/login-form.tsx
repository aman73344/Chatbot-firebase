"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const form = new FormData(event.currentTarget);
    try {
      const result = await signIn("credentials", {
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
        redirect: false,
      });

      if (!result?.ok || result.error) {
        setError("Invalid email or password.");
        return;
      }

      router.push("/chat");
    } catch {
      setError("Could not reach the authentication service. Please try again.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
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
        placeholder="Password"
        aria-label="Password"
        className="w-full border p-2"
      />
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <button className="w-full bg-black p-2 text-white">Login</button>
    </form>
  );
}
