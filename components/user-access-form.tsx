"use client";

import { useActionState } from "react";
import type { UserProfile } from "@/lib/db/base";
import { updateUserRoleAction } from "@/app/superadmin/actions";

export default function UserAccessForm({
  user,
}: {
  user: Pick<UserProfile, "id" | "email" | "role" | "status">;
}) {
  const [state, formAction, pending] = useActionState(updateUserRoleAction, {
    error: null,
    saved: false,
  });

  return (
    <form action={formAction} className="flex shrink-0 flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={user.id} />
      <label className="sr-only" htmlFor={`role-${user.id}`}>Role for {user.email}</label>
      <select
        id={`role-${user.id}`}
        name="role"
        defaultValue={user.role}
        className="rounded border p-2"
        disabled={pending}
      >
        <option value="user">User</option>
        <option value="admin">Admin</option>
        <option value="superadmin">Superadmin</option>
      </select>
      <label className="sr-only" htmlFor={`status-${user.id}`}>
        Account status for {user.email}
      </label>
      <select
        id={`status-${user.id}`}
        name="status"
        defaultValue={user.status === "active" ? "active" : "suspended"}
        className="rounded border p-2"
        disabled={pending}
      >
        <option value="active">Active</option>
        <option value="suspended">Suspended</option>
      </select>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save"}
      </button>
      {state.error ? (
        <p role="alert" className="w-full text-sm text-red-700">{state.error}</p>
      ) : state.saved ? (
        <p role="status" className="w-full text-sm text-green-700">Access updated.</p>
      ) : null}
    </form>
  );
}
