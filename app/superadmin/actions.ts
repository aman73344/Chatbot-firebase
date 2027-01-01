"use server";

import { revalidatePath } from "next/cache";
import { DB } from "@/lib/db";
import { requireRole } from "@/lib/guards";
import { listUserAccess } from "@/lib/users";
import type { Role } from "@/types/next-auth";

const roles: Role[] = ["user", "admin", "superadmin"];

export type UserAccessActionState = { error: string | null; saved: boolean };

export async function updateUserRoleAction(
  _previousState: UserAccessActionState,
  formData: FormData,
): Promise<UserAccessActionState> {
  const session = await requireRole("superadmin");
  const userId = formData.get("userId");
  const submittedRole = formData.get("role");
  const submittedStatus = formData.get("status");
  const role =
    typeof submittedRole === "string"
      ? roles.find((candidate) => candidate === submittedRole)
      : undefined;

  if (
    typeof userId !== "string" ||
    !userId ||
    !role ||
    (submittedStatus !== "active" && submittedStatus !== "suspended")
  ) {
    return { error: "Invalid user access update.", saved: false };
  }

  const users = await listUserAccess();
  const target = users.find((user) => user.id === userId);
  if (!target) {
    return { error: "User no longer exists. Refresh the page and try again.", saved: false };
  }

  const remainingActiveSuperadmins = users.filter(
    (user) =>
      user.id !== userId && user.role === "superadmin" && user.status === "active",
  ).length;
  const targetRemainsActiveSuperadmin = role === "superadmin" && submittedStatus === "active";
  if (remainingActiveSuperadmins + Number(targetRemainsActiveSuperadmin) < 1) {
    return { error: "At least one active superadmin must remain.", saved: false };
  }

  if (target.id === session.user.id && role !== "superadmin") {
    return { error: "You cannot remove your own superadmin role.", saved: false };
  }

  await DB.updateUserAccess(userId, role, submittedStatus);
  revalidatePath("/superadmin");
  return { error: null, saved: true };
}
