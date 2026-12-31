import { connection } from "next/server";
import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

const REQUIRED_ENV = [
  "AUTH_SECRET",
  "FIREBASE_WEB_API_KEY",
  "FIREBASE_PROJECT_ID",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
];

export async function GET() {
  await connection();
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
  const hasAdminCreds = Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY),
  );

  if (missing.length > 0 || !hasAdminCreds) {
    return NextResponse.json(
      { ok: false, missing, hasAdminCreds },
      { status: 500 },
    );
  }

  try {
    const collections = await getAdminDb().listCollections();
    return NextResponse.json({
      ok: true,
      collections: collections.map((collection) => collection.id),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Firebase Admin initialization failed",
      },
      { status: 500 },
    );
  }
}
