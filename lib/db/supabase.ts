import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Role } from "@/types/next-auth";
import { BaseDB, type Chat, type ChatMessage, type UserProfile } from "./base";

type ProfileRow = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  status: string;
};

type ChatRow = {
  id: string;
  owner_id: string;
  owner_email: string | null;
  title: string | null;
  updated_at: string | null;
  created_at: string | null;
};

type MessageRow = {
  role: string;
  content: string;
};

let client: SupabaseClient | undefined;

function getClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for DB_PROVIDER=supabase.");
  }
  client = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  return client;
}

function toUserProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    status: row.status,
  };
}

function toChat(row: ChatRow): Chat {
  return {
    id: row.id,
    ownerId: row.owner_id,
    ownerEmail: row.owner_email,
    title: row.title,
    updatedAt: new Date(row.updated_at ?? row.created_at ?? 0).getTime(),
  };
}

export class SupabaseDB extends BaseDB {
  async ensureUserProfile(uid: string, email: string, name?: string | null): Promise<UserProfile> {
    const existing = await this.getUser(uid);
    if (existing) return existing;

    const { data, error } = await getClient()
      .from("profiles")
      .insert({ id: uid, email, name: name ?? null, role: "user", status: "active" })
      .select("id, email, name, role, status")
      .single();

    if (error) {
      if (error.code === "23505") {
        const concurrentlyCreated = await this.getUser(uid);
        if (concurrentlyCreated) return concurrentlyCreated;
      }
      throw new Error(`Could not create Supabase profile: ${error.message}`);
    }
    if (!data) throw new Error("Supabase did not return the created profile.");
    return toUserProfile(data as ProfileRow);
  }

  async getUser(uid: string): Promise<UserProfile | null> {
    const { data, error } = await getClient()
      .from("profiles")
      .select("id, email, name, role, status")
      .eq("id", uid)
      .maybeSingle();
    if (error) throw new Error(`Could not read Supabase profile: ${error.message}`);
    return data ? toUserProfile(data as ProfileRow) : null;
  }

  async getUsers(): Promise<UserProfile[]> {
    const { data, error } = await getClient()
      .from("profiles")
      .select("id, email, name, role, status");
    if (error) throw new Error(`Could not list Supabase profiles: ${error.message}`);
    return (data ?? []).map((row) => toUserProfile(row as ProfileRow));
  }

  async updateUserAccess(uid: string, role: Role, status: string): Promise<void> {
    const { error } = await getClient()
      .from("profiles")
      .update({ role, status })
      .eq("id", uid);
    if (error) throw new Error(`Could not update Supabase profile: ${error.message}`);
  }

  async deleteUser(uid: string): Promise<void> {
    const { error } = await getClient().from("profiles").delete().eq("id", uid);
    if (error) throw new Error(`Could not delete Supabase profile: ${error.message}`);
  }

  async createChat(ownerId: string, ownerEmail: string | null, title: string): Promise<Chat> {
    const { data, error } = await getClient()
      .from("chats")
      .insert({ owner_id: ownerId, owner_email: ownerEmail, title })
      .select("id, owner_id, owner_email, title, updated_at, created_at")
      .single();
    if (error) throw new Error(`Could not create Supabase chat: ${error.message}`);
    if (!data) throw new Error("Supabase did not return the created chat.");
    return toChat(data as ChatRow);
  }

  async getChat(chatId: string): Promise<Chat | null> {
    const { data, error } = await getClient()
      .from("chats")
      .select("id, owner_id, owner_email, title, updated_at, created_at")
      .eq("id", chatId)
      .maybeSingle();
    if (error) throw new Error(`Could not read Supabase chat: ${error.message}`);
    return data ? toChat(data as ChatRow) : null;
  }

  async listChats(ownerId?: string, limit = 20): Promise<Chat[]> {
    let query = getClient()
      .from("chats")
      .select("id, owner_id, owner_email, title, updated_at, created_at");
    if (ownerId !== undefined) query = query.eq("owner_id", ownerId);
    const { data, error } = await query
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(`Could not list Supabase chats: ${error.message}`);
    return (data ?? []).map((row) => toChat(row as ChatRow));
  }

  async getMessages(chatId: string, limit = 20): Promise<ChatMessage[]> {
    const { data, error } = await getClient()
      .from("messages")
      .select("role, content")
      .eq("chat_id", chatId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(`Could not read Supabase messages: ${error.message}`);

    const messages: ChatMessage[] = [];
    for (const row of (data ?? []).reverse()) {
      const message = row as MessageRow;
      if (typeof message.content !== "string") continue;
      if (message.role === "user") {
        messages.push({ role: "user", text: message.content });
      } else if (message.role === "assistant" || message.role === "model") {
        messages.push({ role: "model", text: message.content });
      }
    }
    return messages;
  }

  async addMessage(chatId: string, role: "user" | "model", text: string): Promise<void> {
    const { error } = await getClient()
      .from("messages")
      .insert({ chat_id: chatId, role: role === "model" ? "assistant" : "user", content: text });
    if (error) throw new Error(`Could not save Supabase message: ${error.message}`);
  }

  async touchChat(chatId: string): Promise<void> {
    const { error } = await getClient()
      .from("chats")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", chatId);
    if (error) throw new Error(`Could not update Supabase chat: ${error.message}`);
  }

  async deleteChat(chatId: string): Promise<void> {
    const { error: messageError } = await getClient()
      .from("messages")
      .delete()
      .eq("chat_id", chatId);
    if (messageError) throw new Error(`Could not delete Supabase chat messages: ${messageError.message}`);

    const { error } = await getClient().from("chats").delete().eq("id", chatId);
    if (error) throw new Error(`Could not delete Supabase chat: ${error.message}`);
  }
}
