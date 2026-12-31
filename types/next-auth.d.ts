import type { DefaultSession } from "next-auth";

export type Role = "user" | "admin" | "superadmin";
export type AuthProvider = "credentials" | "google";

declare module "next-auth" {
  interface User {
    role?: Role;
    provider?: AuthProvider;
  }

  interface Session {
    user: { id: string; role: Role; provider: AuthProvider } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: Role;
    provider?: AuthProvider;
  }
}
