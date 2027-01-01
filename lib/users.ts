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

  const data = snap.data() ?? {};
  const role: Role =
    data.role === "admin" || data.role === "superadmin" || data.role === "user"
      ? data.role
      : "user";
  const status = typeof data.status === "string" && data.status ? data.status : "active";
  return { role, status };
}
