import { auth } from "@/auth";
import { DB } from "@/lib/db";
import { generateReply, type ChatHistoryItem } from "@/lib/gemini";
import { getUserAccess } from "@/lib/users";

function makeTitle(message: string): string {
  const trimmed = message.trim().replace(/\s+/g, " ");
  return trimmed.length > 60 ? `${trimmed.slice(0, 60)}...` : trimmed;
}

async function getActiveUser() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const profile = await getUserAccess(session.user.id);
  if (!profile || profile.status !== "active") return null;

  return { session, profile };
}

export async function GET(request: Request) {
  const user = await getActiveUser();
  if (!user) return Response.json({ error: "Login required" }, { status: 401 });

  const chatId = new URL(request.url).searchParams.get("chatId")?.trim();
  if (!chatId) return Response.json({ error: "chatId required" }, { status: 400 });

  const chat = await DB.getChat(chatId);
  const canViewAllChats =
    user.profile.role === "admin" || user.profile.role === "superadmin";
  if (!chat || (!canViewAllChats && chat.ownerId !== user.session.user.id)) {
    return Response.json({ error: "Chat not found" }, { status: 404 });
  }

  const messages = (await DB.getMessages(chat.id, 200)).map((item) => ({
    role: item.role === "model" ? ("assistant" as const) : ("user" as const),
    text: item.text,
  }));
  return Response.json({ chatId: chat.id, messages });
}

export async function POST(request: Request) {
  const user = await getActiveUser();
  if (!user) return Response.json({ error: "Login required" }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null) {
    return Response.json({ error: "Request body must be an object" }, { status: 400 });
  }

  const message =
    "message" in payload && typeof payload.message === "string"
      ? payload.message.trim()
      : "";
  const requestedChatId =
    "chatId" in payload && typeof payload.chatId === "string"
      ? payload.chatId.trim()
      : "";
  if (!message) return Response.json({ error: "Message required" }, { status: 400 });

  let chat = requestedChatId ? await DB.getChat(requestedChatId) : null;
  if (requestedChatId) {
    if (
      !chat ||
      (user.profile.role !== "superadmin" && chat.ownerId !== user.session.user.id)
    ) {
      return Response.json({ error: "Chat not found" }, { status: 404 });
    }
  } else {
    chat = await DB.createChat(
      user.session.user.id,
      user.session.user.email ?? null,
      makeTitle(message),
    );
  }

  const history: ChatHistoryItem[] = (await DB.getMessages(chat.id, 20)).map((item) => ({
    role: item.role,
    text: item.text,
  }));
  await DB.addMessage(chat.id, "user", message);

  let reply: string;
  try {
    reply = await generateReply(history, message);
  } catch (error) {
    console.error("Gemini chat error:", error);
    const detail =
      process.env.NODE_ENV !== "production" && error instanceof Error
        ? error.message
        : "The AI service could not generate a reply. Please try again.";
    return Response.json({ error: detail }, { status: 502 });
  }

  await DB.addMessage(chat.id, "model", reply);
  await DB.touchChat(chat.id);
  return Response.json({ chatId: chat.id, reply });
}

export async function DELETE(request: Request) {
  const user = await getActiveUser();
  if (!user) return Response.json({ error: "Login required" }, { status: 401 });

  const chatId = new URL(request.url).searchParams.get("chatId")?.trim();
  if (!chatId) return Response.json({ error: "chatId required" }, { status: 400 });

  const chat = await DB.getChat(chatId);
  if (
    !chat ||
    (user.profile.role !== "superadmin" && chat.ownerId !== user.session.user.id)
  ) {
    return Response.json({ error: "Chat not found" }, { status: 404 });
  }

  await DB.deleteChat(chat.id);
  return Response.json({ ok: true });
}
