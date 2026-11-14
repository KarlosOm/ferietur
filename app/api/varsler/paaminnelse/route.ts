import { headers } from "next/headers";
import { adminClient, mailConfigured, sendMail, siteUrl } from "@/lib/server-mail";

/**
 * Kjøres daglig av Vercel Cron (se vercel.json). Sender påminnelse to dager før en frist
 * til dem som ikke har svart ennå.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = (await headers()).get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) return Response.json({ error: "Ikke tillatt" }, { status: 401 });

  const admin = adminClient();
  if (!admin || !mailConfigured()) return Response.json({ skipped: "E-post er ikke satt opp" });

  const target = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const { data: s } = await admin.from("trip_settings").select("*").eq("id", 1).single();
  if (!s) return Response.json({ skipped: "Ingen innstillinger" });

  const [{ data: profiles }, { data: invites }] = await Promise.all([
    admin.from("profiles").select("id,email").eq("notify", true),
    admin.from("invites").select("email"),
  ]);
  const invited = new Set((invites ?? []).map((i) => i.email));
  const members = (profiles ?? []).filter((p) => invited.has(p.email));
  const base = siteUrl(request);
  const sent: Record<string, number> = {};

  if (s.dates_deadline === target && !s.dates_locked) {
    const { data: rows } = await admin.from("availability").select("user_id");
    const answered = new Set((rows ?? []).map((r) => r.user_id));
    const to = members.filter((m) => !answered.has(m.id)).map((m) => m.email);
    sent.datoer = (await sendMail(to, "Husk å legge inn datoer", "Om to dager går fristen ut for å si når du kan reise. Du har ikke svart ennå.", base + "/datoer")).sent;
  }
  if (s.house_deadline === target && !s.houses_locked) {
    const { data: rows } = await admin.from("house_ratings").select("user_id");
    const answered = new Set((rows ?? []).map((r) => r.user_id));
    const to = members.filter((m) => !answered.has(m.id)).map((m) => m.email);
    sent.hus = (await sendMail(to, "Husk å stemme på hus", "Om to dager går fristen ut for å stemme på feriehus. Du har ikke stemt ennå.", base + "/hus")).sent;
  }
  return Response.json({ sent });
}
