import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getAdminAuth } from "@/lib/firebase-admin";
import { ensureUserProfile } from "@/lib/users";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "");
        const password = String(credentials?.password ?? "");
        if (!email || !password) return null;

        const response = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${process.env.FIREBASE_WEB_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, returnSecureToken: true }),
          },
        );
    if (!response.ok) return null;

        const data = await response.json();
        const decoded = await getAdminAuth().verifyIdToken(data.idToken);
        const profile = await ensureUserProfile(
          decoded.uid,
          email,
          decoded.name,
        );
        if (profile.status !== "active") return null;

        return {
          id: decoded.uid,
          email,
          name: decoded.name ?? null,
          role: profile.role,
          provider: "credentials",
        };
      },
    }),
    Credentials({
      id: "firebase",
      credentials: { idToken: {} },
      async authorize(credentials) {
        const idToken = String(credentials?.idToken ?? "");
        if (!idToken) return null;

        const decoded = await getAdminAuth().verifyIdToken(idToken);
        if (!decoded.email) return null;

        const profile = await ensureUserProfile(
          decoded.uid,
          decoded.email,
          decoded.name,
        );
        if (profile.status !== "active") return null;

        return {
          id: decoded.uid,
          email: decoded.email,
          name: decoded.name ?? null,
          role: profile.role,
          provider: "google",
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.provider = user.provider;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub!;
      const role = token.role;
      session.user.role =
        role === "admin" || role === "superadmin" || role === "user"
          ? role
          : "user";
      session.user.provider =
        token.provider === "google" ? "google" : "credentials";
      return session;
    },
  },
});
