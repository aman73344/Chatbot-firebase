import "server-only";
import { FirestoreDB } from "./firestore";
import { SupabaseDB } from "./supabase";
import type { BaseDB } from "./base";

export const DB: BaseDB =
  process.env.DB_PROVIDER === "supabase" ? new SupabaseDB() : new FirestoreDB();