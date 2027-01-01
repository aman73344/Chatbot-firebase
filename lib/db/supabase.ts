import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Role } from "@/types/next-auth";
import { BaseDB, type Chat, type ChatMessage, type UserProfile } from "./base";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

export class SupabaseDB extends BaseDB {
  async ensureUserProfile(uid: string, email: string, name?: string | null): Promise<UserProfile> {
    const existing = await this.getUser(uid);
    if (existing) return existing;
    const { data, error } = await supabase
      .from("profiles")
      .insert({ id: uid, email, name: name ?? null, role: "user", status: "active" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as UserProfile;
  }

  async getUser(uid: string): Promise<UserProfile | null> {
    const { data, error } = await supabase
      .from("profiles").select("*").eq("id", uid).maybeSingle();
    if (error) throw new Error(error.message);
    return data as UserProfile | null;
  }

  async getUsers(): Promise<UserProfile[]> {
    const { data, error } = await supabase.from("profiles").select("*");
    if (error) throw new Error(error.message);
    return data as UserProfile[];
  }

  async updateUserAccess(uid: string, role: Role, status: string): Promise<void> {
    const { error } = await supabase.from("profiles").update({ role, status }).eq("id", uid);
    if (error) throw new Error(error.message);
  }

  async deleteUser(uid: string): Promise<void> {
    const { error } = await supabase.from("profiles").delete().eq("id", uid);
    if (error) throw new Error(error.message);
  }

  async createChat(ownerId: string, ownerEmail: string | null, title: string): Promise<Chat> {
    const { data, error } = await supabase
      .from("chats")
      .insert({ owner_id: ownerId, owner_email: ownerEmail, title })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      ownerId: data.owner_id,
      ownerEmail: data.owner_email,
      title: data.title,
      updatedAt: new Date(data.updated_at ?? data.created_at ?? Date.now()).getTime(),
    };
  }

  async getChat(chatId: string): Promise<Chat | null> {
    const { data, error } = await supabase
      .from("chats").select("*").eq("id", chatId).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return {
      id: data.id,
      ownerId: data.owner_id,
      ownerEmail: data.owner_email,
      title: data.title,
      updatedAt: new Date(data.updated_at ?? data.created_at ?? 0).getTime(),
    };
  }

  async listChats(ownerId?: string, limit = 20): Promise<Chat[]> {
    const query = ownerId
      ? supabase.from("chats").select("*").eq("owner_id", ownerId)
      : supabase.from("chats").select("*");
    const { data, error } = await query
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []).map((row: { id: string; owner_id: string; owner_email: string | null; title: string | null; updated_at?: string; created_at?: string }) => ({
      id: row.id,
      ownerId: row.owner_id,
      ownerEmail: row.owner_email,
      title: row.title,
      updatedAt: new Date(row.updated_at ?? row.created_at ?? 0).getTime(),
    }));
  }

  async getMessages(chatId: string, limit = 20): Promise<ChatMessage[]> {
    const { data, error } = await supabase
      .from("messages")
      .select("role, content")
      .eq("chat_id", chatId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data as ChatMessage[]).reverse();
  }

  async addMessage(chatId: string, role: "user" | "assistant", content: string): Promise<void> {
    const { error } = await supabase
      .from("messages").insert({ chat_id: chatId, role, content });
    if (error) throw new Error(error.message);
  }

  async touchChat(chatId: string): Promise<void> {
    const { error } = await supabase
      .from("chats").update({ updated_at: new Date().toISOString() }).eq("id", chatId);
    if (error) throw new Error(error.message);
  }

  async deleteChat(chatId: string): Promise<void> {
    const { error: msgError } = await supabase.from("messages").delete().eq("chat_id", chatId);
    if (msgError) throw new Error(msgError.message);
    const { error } = await supabase.from("chats").delete().eq("id", chatId);
    if (error) throw new Error(error.message);
  }
}
