import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createDemoClient } from "./demo";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Demomodus (NEXT_PUBLIC_DEMO=1): eksempeldata lagret lokalt i nettleseren, uten database og innlogging. */
export const demo = process.env.NEXT_PUBLIC_DEMO === "1";

/** False til .env.local er fylt ut – da viser appen en oppsettsmelding i stedet for å feile. */
export const configured = demo || Boolean(url && key);

export const supabase: SupabaseClient = demo
  ? (createDemoClient() as SupabaseClient)
  : createClient(url || "http://localhost:54321", key || "mangler-nokkel");
