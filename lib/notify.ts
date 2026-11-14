import { demo, supabase } from "./supabase";

/** Ber serveren sende e-postvarsel til deltagere som har varsler på. Feiler stille – varsler er ikke kritiske. */
export async function sendNotification(kind: "hus" | "frist" | "valg", subject: string, text: string, link: string) {
  if (demo) return;
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    await fetch("/api/varsler", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ kind, subject, text, link }),
    });
  } catch {
    // ignorer
  }
}
