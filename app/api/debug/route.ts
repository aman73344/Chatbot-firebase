import { NextResponse } from "next/server";

export async function GET() {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    let webApiKeyCheck: { ok: boolean; status?: number; code?: string; note?: string } = {
      ok: false,
    };
    const apiKey = process.env.FIREBASE_WEB_API_KEY;
    if (apiKey) {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "diagnostic-invalid@example.com",
            password: "diagnostic-invalid-password",
            returnSecureToken: true,
          }),
          cache: "no-store",
        },
      );
      const body = (await res.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      const code = body.error?.message;
      const keyAccepted =
        res.status === 400 &&
        (code === "EMAIL_NOT_FOUND" ||
          code === "INVALID_LOGIN_CREDENTIALS" ||
          code === "INVALID_PASSWORD");
      webApiKeyCheck = {
        ok: keyAccepted,
        status: res.status,
        code,
        note: keyAccepted
          ? "Firebase Web API key is valid and Identity Toolkit responded."
          : "Unexpected Identity Toolkit response; check FIREBASE_WEB_API_KEY/project.",
      };
    } else {
      webApiKeyCheck = { ok: false, code: "MISSING_FIREBASE_WEB_API_KEY" };
    }

    let adminCheck: { ok: boolean; code?: string } = { ok: false };
    try {
      const { getAdminAuth } = await import("@/lib/firebase-admin");
      await getAdminAuth().listUsers(1);
      adminCheck = { ok: true };
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code?: unknown }).code)
          : undefined;
      adminCheck = { ok: false, code: code ?? (error instanceof Error ? error.message : String(error)) };
    }

    return NextResponse.json({
      ok: true,
      hasSession: Boolean(session),
      envProjectId: process.env.FIREBASE_PROJECT_ID ?? null,
      adminCheck,
      webApiKeyCheck,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack?.slice(0, 1500) : undefined,
      },
      { status: 500 },
    );
  }
}
