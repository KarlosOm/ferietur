import { adminClient, mailConfigured, sendMail, siteUrl } from "@/lib/server-mail";

const KINDS = ["hus", "frist", "valg"] as const;

/** Sender e-postvarsel til deltagere med varsler på. Krever innlogget, invitert bruker. */
export async function POST(request: Request) {
  const admin = adminClient();
  if (!admin || !mailConfigured()) return Response.json({ skipped: "E-post er ikke satt opp" });

  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return Response.json({ error: "Ikke innlogget" }, { status: 401 });
  const { data: auth } = await admin.auth.getUser(token);
  const email = auth.user?.email?.toLowerCase();
  if (!auth.user || !email) return Response.json({ error: "Ikke innlogget" }, { status: 401 });

  const { data: invite } = await admin.from("invites").select("is_organizer").eq("email", email).maybeSingle();
  if (!invite) return Response.json({ error: "Ikke invitert" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const kind = body?.kind as (typeof KINDS)[number];
  const subject = typeof body?.subject === "string" ? body.subject.slice(0, 120) : "";
  const text = typeof body?.text === "string" ? body.text.slice(0, 600) : "";
  const link = typeof body?.link === "string" && /^\/[a-z]*$/.test(body.link) ? body.link : "/";
  if (!KINDS.includes(kind) || !subject || !text) return Response.json({ error: "Ugyldig forespørsel" }, { status: 400 });
  if (kind !== "hus" && !invite.is_organizer) return Response.json({ error: "Bare arrangør" }, { status: 403 });

  const { data: profiles } = await admin.from("profiles").select("email").eq("notify", true).neq("id", auth.user.id);
  const { data: invites } = await admin.from("invites").select("email");
  const invited = new Set((invites ?? []).map((i) => i.email));
  const recipients = (profiles ?? []).map((p) => p.email).filter((e) => invited.has(e));

  try {
    const result = await sendMail(recipients, subject, text, siteUrl(request) + link);
    return Response.json(result);
  } catch (e) {
    console.error("Kunne ikke sende varsel", e);
    return Response.json({ error: "Sending feilet" }, { status: 502 });
  }
}
