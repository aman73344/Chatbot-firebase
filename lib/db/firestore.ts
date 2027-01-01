import "server-only";
import { FieldValue, type QueryDocumentSnapshot } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase-admin";
import type { Role } from "@/types/next-auth";
import { BaseDB, type Chat, type ChatMessage, type UserProfile } from "./base";

export class FirestoreDB extends BaseDB {
  async ensureUserProfile(uid: string, email: string, name?: string | null): Promise<UserProfile> {
    const ref = getAdminDb().collection("users").doc(uid);
    const snap = await ref.get();
    if (!snap.exists) {
      await ref.set({
        email,
        name: name ?? null,
        role: "user",
        status: "active",
        createdAt: FieldValue.serverTimestamp(),
      });
      return { id: uid, email, name: name ?? null, role: "user", status: "active" };
    }
    const d = snap.data()!;
    return { id: uid, email: d.email, name: d.name ?? null, role: d.role, status: d.status };
  }

  async getUser(uid: string): Promise<UserProfile | null> {
    const snap = await getAdminDb().collection("users").doc(uid).get();
    if (!snap.exists) return null;
    const d = snap.data()!;
    return { id: uid, email: d.email, name: d.name ?? null, role: d.role, status: d.status };
  }

  async getUsers(): Promise<UserProfile[]> {
    const snap = await getAdminDb().collection("users").get();
    return snap.docs.map((doc: QueryDocumentSnapshot) => {
      const d = doc.data();
      return { id: doc.id, email: d.email, name: d.name ?? null, role: d.role, status: d.status };
    });
  }

  async updateUserAccess(uid: string, role: Role, status: string): Promise<void> {
    await getAdminDb().collection("users").doc(uid).update({ role, status });
  }

  async deleteUser(uid: string): Promise<void> {
    await getAdminDb().collection("users").doc(uid).delete();
  }

  async createChat(ownerId: string, ownerEmail: string | null, title: string): Promise<Chat> {
    const ref = await getAdminDb().collection("chats").add({
      ownerId,
      ownerEmail,
      title,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { id: ref.id, ownerId, ownerEmail, title, updatedAt: Date.now() };
  }

  async getChat(chatId: string): Promise<Chat | null> {
    const snap = await getAdminDb().collection("chats").doc(chatId).get();
    if (!snap.exists) return null;
    const d = snap.data()!;
    return {
      id: chatId,
      ownerId: d.ownerId,
      ownerEmail: d.ownerEmail ?? null,
      title: d.title ?? null,
      updatedAt: typeof d.updatedAt?.toMillis === "function" ? d.updatedAt.toMillis() : 0,
    };
  }

  async listChats(ownerId?: string, limit = 20): Promise<Chat[]> {
    const col = getAdminDb().collection("chats");
    const snap = await (ownerId ? col.where("ownerId", "==", ownerId) : col).get();
    return snap.docs
      .map((doc: QueryDocumentSnapshot) => {
        const d = doc.data();
        return {
          id: doc.id,
          ownerId: d.ownerId,
          ownerEmail: d.ownerEmail ?? null,
          title: d.title ?? null,
          updatedAt: typeof d.updatedAt?.toMillis === "function" ? d.updatedAt.toMillis() : 0,
        };
      })
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, limit);
  }

  async getMessages(chatId: string, limit = 20): Promise<ChatMessage[]> {
    const snap = await getAdminDb()
      .collection("chats").doc(chatId)
      .collection("messages")
      .orderBy("createdAt")
      .limitToLast(limit)
      .get();
    return snap.docs.map((doc: QueryDocumentSnapshot) => {
      const d = doc.data();
      return { role: d.role, content: d.content };
    });
  }

  async addMessage(chatId: string, role: "user" | "assistant", content: string): Promise<void> {
    await getAdminDb().collection("chats").doc(chatId).collection("messages").add({
      role,
      content,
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
    const msgs = await docRef.collection("messages").get();
    await Promise.all(msgs.docs.map((doc) => doc.ref.delete()));
    await docRef.delete();
  }
}
