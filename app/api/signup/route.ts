import { getAdminAuth } from "@/lib/firebase-admin";
import { ensureUserProfile } from "@/lib/users";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null) {
    return Response.json({ error: "Request body must be an object." }, { status: 400 });
  }

  const email = "email" in payload && typeof payload.email === "string"
    ? payload.email.trim()
    : "";
  const password = "password" in payload && typeof payload.password === "string"
    ? payload.password
    : "";
  const name = "name" in payload && typeof payload.name === "string"
    ? payload.name.trim()
    : undefined;

  if (!email || password.length < 6) {
    return Response.json(
      { error: "A valid email and a password of at least 6 characters are required." },
      { status: 400 },
    );
  }

  const user = await getAdminAuth().createUser({
    email,
    password,
    displayName: name || undefined,
  });
  const profile = await ensureUserProfile(user.uid, email, user.displayName);

  return Response.json(
    { id: user.uid, email: user.email, role: profile.role },
    { status: 201 },
  );
}
