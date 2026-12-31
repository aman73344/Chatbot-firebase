import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await io();
  const session = await auth();
  if (session) redirect("/chat");

  return (
    <main
      style={{
        maxWidth: 720,
        margin: "0 auto",
        padding: "5rem 1.5rem",
        fontFamily: "Arial, sans-serif",
        lineHeight: 1.6,
        color: "#171717",
      }}
    >
      <p style={{ color: "#555", fontSize: 14, fontWeight: 700 }}>
        AI CHATBOT
      </p>
      <h1 style={{ fontSize: 40, lineHeight: 1.15 }}>Your app is running</h1>
      <p>
        The application routes are ready. Use these endpoints to connect your
        account and authentication flows.
      </p>
      <nav
        aria-label="Account"
        style={{ display: "flex", gap: "1rem", marginTop: "2rem" }}
      >
        <a
          href="/login"
          style={{
            background: "#171717",
            color: "#fff",
            padding: "0.65rem 1rem",
            textDecoration: "none",
          }}
        >
          Login
        </a>
        <a
          href="/signup"
          style={{
            border: "1px solid #171717",
            color: "#171717",
            padding: "0.65rem 1rem",
            textDecoration: "none",
          }}
        >
          Sign up
        </a>
      </nav>
      <h2 style={{ marginTop: 40 }}>API routes</h2>
      <ul>
        <li>
          <code>POST /api/signup</code> — create an account
        </li>
        <li>
          <code>/api/auth/[...nextauth]</code> — authentication
        </li>
        <li>
          <code>GET /api/health</code> — check the Firebase connection
        </li>
      </ul>
    </main>
  );
}
