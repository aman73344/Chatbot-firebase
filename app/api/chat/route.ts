import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { DB } from "@/lib/db";
import { generateReply } from "@/lib/gemini";
import { getUserAccess } from "@/lib/users";

async function getActiveUser() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const profile = await getUserAccess(session.user.id);
  if (!profile || profile.status !== "active") return null;

  return { session, profile };
}

export async function GET(req: Request) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const chatId = searchParams.get("chatId")?.trim();
  if (!chatId) return NextResponse.json({ error: "chatId required" }, { status: 400 });

  const chat = await DB.getChat(chatId);
  const canViewAllChats = user.profile.role === "admin" || user.profile.role === "superadmin";
  if (!chat || (!canViewAllChats && chat.ownerId !== user.session.user.id)) {
    return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  }

  const messages = (await DB.getMessages(chat.id, 200)).map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    text: m.content,
  }));
  return NextResponse.json({ chatId: chat.id, messages });
}

export async function POST(req: Request) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null) {
    return NextResponse.json({ error: "Request body must be an object" }, { status: 400 });
  }

  const message =
    "message" in payload && typeof payload.message === "string" ? payload.message.trim() : "";
  const chatId =
    "chatId" in payload && typeof payload.chatId === "string" ? payload.chatId.trim() : "";
  if (!message) return NextResponse.json({ error: "Message required" }, { status: 400 });

  let chat;
  if (chatId) {
    chat = await DB.getChat(chatId);
    if (
      !chat ||
      (user.profile.role !== "superadmin" && chat.ownerId !== user.session.user.id)
    ) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }
  } else {
    chat = await DB.createChat(
      user.session.user.id,
      user.session.user.email ?? null,
      message.slice(0, 60),
    );
  }

  const history = (await DB.getMessages(chat.id, 20)).map((m) => ({
    role: m.role === "user" ? ("user" as const) : ("model" as const),
    text: m.content,
  }));
  await DB.addMessage(chat.id, "user", message);

  let reply: string;
  try {
    reply = await generateReply(history, message);
  } catch (e) {
    console.log("GEMINI ERROR:", e);
    return NextResponse.json({ error: "AI service error" }, { status: 502 });
  }

  await DB.addMessage(chat.id, "assistant", reply);
  await DB.touchChat(chat.id);
  return NextResponse.json({ chatId: chat.id, reply });
}

export async function DELETE(req: Request) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const chatId = searchParams.get("chatId")?.trim();
  if (!chatId) return NextResponse.json({ error: "chatId required" }, { status: 400 });

  const chat = await DB.getChat(chatId);
  if (
    !chat ||
    (user.profile.role !== "superadmin" && chat.ownerId !== user.session.user.id)
  ) {
    return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  }

  await DB.deleteChat(chat.id);
  return NextResponse.json({ ok: true });
}
