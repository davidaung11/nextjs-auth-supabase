
import { createClient } from "@supabase/supabase-js";


export function supabaseAnon() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, anon, { auth: { persistSession: false } });
}


export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export function rest(token?: string) {
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1`;
  const headers: Record<string, string> = {
    apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    Accept: "application/json",
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return { url, headers };
}
