import { NextResponse } from "next/server";

const REQUIRED_ENV = [
  "AUTH_SECRET",
  "FIREBASE_WEB_API_KEY",
  "FIREBASE_PROJECT_ID",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
];

export async function GET() {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
  const hasAdminCreds = Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY),
  );
  return NextResponse.json({
    ok: missing.length === 0 && hasAdminCreds,
    missing,
    hasAdminCreds,
  });
}
