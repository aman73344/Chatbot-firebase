import { NextResponse } from "next/server";

export async function GET() {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();
    return NextResponse.json({ ok: true, hasSession: Boolean(session) });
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
