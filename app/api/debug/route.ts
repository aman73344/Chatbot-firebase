import { NextResponse } from "next/server";

export async function GET() {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    let webApiKeyCheck: { ok: boolean; status?: number; code?: string } = {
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
      webApiKeyCheck = {
        ok: res.status === 400 && body.error?.message === "EMAIL_NOT_FOUND",
        status: res.status,
        code: body.error?.message,
      };
    } else {
      webApiKeyCheck = { ok: false, code: "MISSING_FIREBASE_WEB_API_KEY" };
    }

    return NextResponse.json({
      ok: true,
      hasSession: Boolean(session),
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
