import "server-only";
import type { Role } from "@/types/next-auth";

export type UserProfile = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  status: string;
};

export type Chat = {
  id: string;
  ownerId: string;
  ownerEmail: string | null;
  title: string | null;
  updatedAt: number;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

//get,create,update,delete,query,translator
//get(id)
//get(tableOrCollection)PaginatedList
//query(SELECT*WHEREuserid=1234567890):translator()->sql->firebasequery

export abstract class BaseDB {
  // Users
  abstract ensureUserProfile(uid: string, email: string, name?: string | null): Promise<UserProfile>;
  abstract getUser(uid: string): Promise<UserProfile | null>;
  abstract getUsers(): Promise<UserProfile[]>;
  abstract updateUserAccess(uid: string, role: Role, status: string): Promise<void>;
  abstract deleteUser(uid: string): Promise<void>;

  // Chats + messages
  abstract createChat(ownerId: string, ownerEmail: string | null, title: string): Promise<Chat>;
  abstract getChat(chatId: string): Promise<Chat | null>;
  abstract listChats(ownerId?: string, limit?: number): Promise<Chat[]>;
  abstract getMessages(chatId: string, limit?: number): Promise<ChatMessage[]>;
  abstract addMessage(chatId: string, role: "user" | "assistant", content: string): Promise<void>;
  abstract touchChat(chatId: string): Promise<void>;
  abstract deleteChat(chatId: string): Promise<void>;
}