import { createClient } from "@supabase/supabase-js";

/** Sjekker at forespørselen kommer fra en innlogget, invitert bruker (alltid ok i lokal demomodus). */
export async function isMemberRequest(request: Request): Promise<boolean> {
  if (process.env.NEXT_PUBLIC_DEMO === "1") return true;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!supabaseUrl || !anonKey || !token) return false;
  // Spør databasen som brukeren selv: is_member() er sann bare for inviterte.
  const asUser = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await asUser.rpc("is_member");
  return !error && data === true;
}
