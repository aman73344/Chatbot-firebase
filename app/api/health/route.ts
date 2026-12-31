import { connection } from "next/server";
import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

export async function GET() {
  await connection();
  const collections = await getAdminDb().listCollections();
  return NextResponse.json({
    ok: true,
    collections: collections.map((collection) => collection.id),
  });
}
