import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getUserAccess } from "@/lib/users";
import type { Role } from "@/types/next-auth";

const rank: Record<Role, number> = { user: 1, admin: 2, superadmin: 3 };

export async function requireUser() {
  await io();
  const session = await auth();
  if (!session) redirect("/login");

  const profile = await getUserAccess(session.user.id);
  if (!profile || profile.status !== "active") redirect("/login");

  session.user.role = profile.role;
  return session;
}

export async function requireRole(minimum: Role) {
  const session = await requireUser();
  if (rank[session.user.role] < rank[minimum]) redirect("/dashboard");
  return session;
}
