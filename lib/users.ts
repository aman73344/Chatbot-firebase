import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase-admin";
import type { Role } from "@/types/next-auth";

export async function ensureUserProfile(
  uid: string,
  email: string,
  name?: string | null,
) {
  const ref = getAdminDb().collection("users").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set({
      email,
      name: name ?? null,
      role: "user" as Role,
      status: "active",
      createdAt: FieldValue.serverTimestamp(),
    });
    return { role: "user" as Role, status: "active" };
  }

  const data = snap.data()!;
  return { role: data.role as Role, status: data.status as string };
}
