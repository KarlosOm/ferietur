import { isMemberRequest } from "@/lib/server-auth";

/**
 * Slår opp koordinater for et stedsnavn (f.eks. «Murlo, Toscana») via OpenStreetMap (Nominatim).
 * Bare stedsnavnet sendes videre – ingen opplysninger om brukeren.
 */
export async function POST(request: Request) {
  if (!(await isMemberRequest(request))) return Response.json({ error: "Ikke tillatt" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (query.length < 2 || query.length > 200) return Response.json({ error: "Ugyldig sted" }, { status: 400 });

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("accept-language", "it,en");
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "ferietur-planlegger/1.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const hits = (await res.json()) as { lat: string; lon: string; display_name: string }[];
    if (!hits.length) return Response.json({ found: false });
    const lat = Number(hits[0].lat);
    const lng = Number(hits[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return Response.json({ found: false });
    return Response.json({ found: true, lat, lng, label: hits[0].display_name });
  } catch {
    return Response.json({ error: "Fikk ikke slått opp stedet" }, { status: 502 });
  }
}
