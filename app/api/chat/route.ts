import { FieldValue } from "firebase-admin/firestore";
import { auth } from "@/auth";
import { getAdminDb } from "@/lib/firebase-admin";
import { generateReply, type ChatHistoryItem } from "@/lib/gemini";

type ChatMessage = {
  role: "user" | "model";
  text: string;
  createdAt?: { toMillis?: () => number };
};

function makeTitle(message: string): string {
  const trimmed = message.trim().replace(/\s+/g, " ");
  return trimmed.length > 60 ? `${trimmed.slice(0, 60)}...` : trimmed;
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null) {
    return Response.json({ error: "Request body must be an object." }, { status: 400 });
  }

  const message =
    "message" in payload && typeof payload.message === "string"
      ? payload.message.trim()
      : "";
  const requestedChatId =
    "chatId" in payload && typeof payload.chatId === "string"
      ? payload.chatId.trim()
      : "";

  if (!message) {
    return Response.json({ error: "Message is required." }, { status: 400 });
  }

  const db = getAdminDb();
  let chatRef: FirebaseFirestore.DocumentReference;

  if (requestedChatId) {
    chatRef = db.collection("chats").doc(requestedChatId);
    const chatSnap = await chatRef.get();
    if (!chatSnap.exists) {
      return Response.json({ error: "Chat not found." }, { status: 404 });
    }
    const chat = chatSnap.data();
    if (chat?.ownerId !== session.user.id) {
      return Response.json({ error: "Chat not found." }, { status: 404 });
    }
  } else {
    chatRef = db.collection("chats").doc();
    await chatRef.set({
      ownerId: session.user.id,
      ownerEmail: session.user.email ?? null,
      title: makeTitle(message),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  const messagesRef = chatRef.collection("messages");
  const historySnap = await messagesRef.orderBy("createdAt", "desc").limit(20).get();
  const history = historySnap.docs
    .reverse()
    .map((doc) => doc.data() as ChatMessage)
    .filter(
      (item): item is ChatHistoryItem =>
        (item.role === "user" || item.role === "model") &&
        typeof item.text === "string",
    )
    .map((item) => ({ role: item.role, text: item.text }));

  await messagesRef.add({
    role: "user",
    text: message,
    createdAt: FieldValue.serverTimestamp(),
  });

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

  await messagesRef.add({
    role: "model",
    text: reply,
    createdAt: FieldValue.serverTimestamp(),
  });

  await chatRef.update({ updatedAt: FieldValue.serverTimestamp() });

  return Response.json({ chatId: chatRef.id, reply });
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const chatId = new URL(request.url).searchParams.get("chatId")?.trim() ?? "";
  if (!chatId) {
    return Response.json({ error: "chatId is required." }, { status: 400 });
  }

  const chatRef = getAdminDb().collection("chats").doc(chatId);
  const chatSnap = await chatRef.get();
  if (!chatSnap.exists) {
    return Response.json({ error: "Chat not found." }, { status: 404 });
  }

  const chat = chatSnap.data();
  if (chat?.ownerId !== session.user.id) {
    return Response.json({ error: "Chat not found." }, { status: 404 });
  }

  const snap = await chatRef.collection("messages").orderBy("createdAt", "asc").get();
  const messages = snap.docs
    .map((doc) => doc.data() as ChatMessage)
    .filter(
      (item): item is ChatHistoryItem =>
        (item.role === "user" || item.role === "model") &&
        typeof item.text === "string",
    )
    .map((item) => ({
      role: item.role === "user" ? ("user" as const) : ("assistant" as const),
      text: item.text,
    }));

  return Response.json({ chatId, messages });
}
