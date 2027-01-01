import "server-only";
import { BaseDB } from "./base";
import { FirestoreDB } from "./firestore";
import { SupabaseDB } from "./supabase";

const provider = process.env.DB_PROVIDER;

function createDB(): BaseDB {
  if (provider === "supabase") return new SupabaseDB();
  if (provider === "firestore") return new FirestoreDB();
  throw new Error('DB_PROVIDER must be set to either "supabase" or "firestore".');
}

export const DB = createDB();