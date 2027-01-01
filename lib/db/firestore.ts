import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase-admin";
import type { Role } from "@/types/next-auth";
import { BaseDB, type Chat, type ChatMessage, type UserProfile } from "./base";

const roles: Role[] = ["user", "admin", "superadmin"];

function toUserProfile(id: string, data: FirebaseFirestore.DocumentData): UserProfile {
  return {
    id,
    email: typeof data.email === "string" ? data.email : "",
    name: typeof data.name === "string" ? data.name : null,
    role: roles.includes(data.role) ? data.role : "user",
    status: typeof data.status === "string" ? data.status : "active",
  };
}

function toChat(id: string, data: FirebaseFirestore.DocumentData): Chat {
  return {
    id,
    ownerId: typeof data.ownerId === "string" ? data.ownerId : "",
    ownerEmail: typeof data.ownerEmail === "string" ? data.ownerEmail : null,
    title: typeof data.title === "string" ? data.title : null,
    updatedAt:
      typeof data.updatedAt?.toMillis === "function" ? data.updatedAt.toMillis() : 0,
  };
}

export class FirestoreDB extends BaseDB {
  async ensureUserProfile(uid: string, email: string, name?: string | null): Promise<UserProfile> {
    const ref = getAdminDb().collection("users").doc(uid);
    const snap = await ref.get();
    if (!snap.exists) {
      const profile = {
        id: uid,
        email,
        name: name ?? null,
        role: "user" as const,
        status: "active",
      };
      await ref.set({
        email: profile.email,
        name: profile.name,
        role: profile.role,
        status: profile.status,
        createdAt: FieldValue.serverTimestamp(),
      });
      return profile;
    }

    return toUserProfile(uid, snap.data() ?? {});
  }

  async getUser(uid: string): Promise<UserProfile | null> {
    const snap = await getAdminDb().collection("users").doc(uid).get();
    return snap.exists ? toUserProfile(uid, snap.data() ?? {}) : null;
  }

  async getUsers(): Promise<UserProfile[]> {
    const snap = await getAdminDb().collection("users").get();
    return snap.docs.map((doc) => toUserProfile(doc.id, doc.data()));
  }

  async updateUserAccess(uid: string, role: Role, status: string): Promise<void> {
    await getAdminDb().collection("users").doc(uid).update({ role, status });
  }

  async deleteUser(uid: string): Promise<void> {
    await getAdminDb().collection("users").doc(uid).delete();
  }

  async createChat(ownerId: string, ownerEmail: string | null, title: string): Promise<Chat> {
    const now = Date.now();
    const ref = await getAdminDb().collection("chats").add({
      ownerId,
      ownerEmail,
      title,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { id: ref.id, ownerId, ownerEmail, title, updatedAt: now };
  }

  async getChat(chatId: string): Promise<Chat | null> {
    const snap = await getAdminDb().collection("chats").doc(chatId).get();
    if (!snap.exists) return null;
    return toChat(snap.id, snap.data() ?? {});
  }

  async listChats(ownerId?: string, limit = 20): Promise<Chat[]> {
    const collection = getAdminDb().collection("chats");
    const snap =
      ownerId === undefined
        ? await collection.get()
        : await collection.where("ownerId", "==", ownerId).get();
    return snap.docs
      .map((doc) => toChat(doc.id, doc.data()))
      .sort((left, right) => right.updatedAt - left.updatedAt)
      .slice(0, limit);
  }

  async getMessages(chatId: string, limit = 20): Promise<ChatMessage[]> {
    const snap = await getAdminDb()
      .collection("chats")
      .doc(chatId)
      .collection("messages")
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();

    return snap.docs.reverse().flatMap((doc): ChatMessage[] => {
      const data = doc.data();
      const text =
        typeof data.text === "string"
          ? data.text
          : typeof data.content === "string"
            ? data.content
            : null;
      if (text === null) return [];
      if (data.role === "user") return [{ role: "user" as const, text }];
      if (data.role === "model" || data.role === "assistant") {
        return [{ role: "model" as const, text }];
      }
      return [];
    });
  }

  async addMessage(chatId: string, role: "user" | "model", text: string): Promise<void> {
    await getAdminDb().collection("chats").doc(chatId).collection("messages").add({
      role,
      text,
      createdAt: FieldValue.serverTimestamp(),
    });
  }

  async touchChat(chatId: string): Promise<void> {
    await getAdminDb().collection("chats").doc(chatId).update({
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  async deleteChat(chatId: string): Promise<void> {
    const docRef = getAdminDb().collection("chats").doc(chatId);
    const messages = await docRef.collection("messages").get();
    await Promise.all(messages.docs.map((doc) => doc.ref.delete()));
    await docRef.delete();
  }
}
