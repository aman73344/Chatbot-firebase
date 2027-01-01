import "server-only";
import { DB } from "@/lib/db";
import type { Role } from "@/types/next-auth";

const VALID_ROLES: Role[] = ["user", "admin", "superadmin"];

function normalizeRole(value: unknown): Role {
  return typeof value === "string" && (VALID_ROLES as string[]).includes(value)
    ? (value as Role)
    : "user";
}

function normalizeStatus(value: unknown): string {
  return typeof value === "string" && value ? value : "active";
}

export async function ensureUserProfile(uid: string, email: string, name?: string | null) {
  const profile = await DB.ensureUserProfile(uid, email, name);
  return { ...profile, role: normalizeRole(profile.role), status: normalizeStatus(profile.status) };
}

export async function getUserAccess(uid: string) {
  const profile = await DB.getUser(uid);
  if (!profile) return null;
  return { ...profile, role: normalizeRole(profile.role), status: normalizeStatus(profile.status) };
}

export async function listUserAccess() {
  const profiles = await DB.getUsers();
  return profiles.map((profile) => ({
    ...profile,
    role: normalizeRole(profile.role),
    status: normalizeStatus(profile.status),
  }));
}
