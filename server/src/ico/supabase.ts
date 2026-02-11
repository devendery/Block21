import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ICOConfig } from "./config";

let cached: SupabaseClient | null = null;

export function getSupabase(config: ICOConfig) {
  if (cached) return cached;
  cached = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}

