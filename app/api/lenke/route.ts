import { fetchPreview } from "@/lib/link-preview";
import { isMemberRequest } from "@/lib/server-auth";

/** Henter tittel og bilde fra en annonse-lenke. Krever innlogget, invitert bruker (unntatt i lokal demomodus). */
export async function POST(request: Request) {
  if (!(await isMemberRequest(request))) return Response.json({ error: "Ikke tillatt" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!/^https?:\/\//i.test(url) || url.length > 2000) return Response.json({ error: "Ugyldig lenke" }, { status: 400 });

  try {
    return Response.json(await fetchPreview(url));
  } catch {
    return Response.json({ error: "Kunne ikke hente informasjon fra lenken" }, { status: 502 });
  }
}
