import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** Kun til bruk på serveren. Henter tittel og bilde (Open Graph) fra en nettside. */

export type LinkPreview = { title: string | null; image: string | null };

const MAX_BYTES = 600_000;
const TIMEOUT_MS = 7000;
const MAX_REDIRECTS = 4;

/** Private, lokale og reserverte adresser skal aldri hentes (hindrer at ruten brukes til å nå interne tjenester). */
export function isPrivateAddress(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  if (v === 6) {
    const s = ip.toLowerCase();
    if (s === "::" || s === "::1") return true;
    const mapped = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    if (s.startsWith("::ffff:")) return true;
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(s);
  }
  return true;
}

async function assertPublic(url: URL) {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Bare http og https støttes");
  if (url.port && url.port !== "80" && url.port !== "443") throw new Error("Porten er ikke tillatt");
  if (url.username || url.password) throw new Error("Lenken kan ikke inneholde brukernavn");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) throw new Error("Adressen er ikke tillatt");
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

/** Plukker ut tittel og bilde fra HTML. Eksportert for testing. */
export function parsePreview(html: string, baseUrl: string): LinkPreview {
  const metas = new Map<string, string>();
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attr = (name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
    const key = attr("property") ?? attr("name");
    const content = attr("content");
    if (!key || !content) continue;
    const k = (key[2] ?? key[3] ?? key[4] ?? "").toLowerCase();
    const v = decodeEntities(content[2] ?? content[3] ?? content[4] ?? "").trim();
    if (k && v && !metas.has(k)) metas.set(k, v);
  }
  const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const rawTitle = metas.get("og:title") ?? metas.get("twitter:title") ?? (titleTag ? decodeEntities(titleTag) : null);
  const title = rawTitle ? rawTitle.replace(/\s+/g, " ").trim().slice(0, 120) || null : null;

  let image: string | null = null;
  const rawImage = metas.get("og:image:secure_url") ?? metas.get("og:image") ?? metas.get("twitter:image") ?? metas.get("twitter:image:src");
  if (rawImage) {
    try {
      const u = new URL(rawImage, baseUrl);
      if (u.protocol === "http:" || u.protocol === "https:") image = u.toString();
    } catch {
      // ugyldig bildeadresse – hopp over
    }
  }
  return { title, image };
}

export async function fetchPreview(input: string): Promise<LinkPreview> {
  let url = new URL(input);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertPublic(url);
      const res = await fetch(url, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; link-preview/1.0)",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "nb,en;q=0.8",
        },
      });
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) throw new Error("Ugyldig videresending");
        url = new URL(location, url);
        continue;
      }
      if (!res.ok) throw new Error(`Siden svarte ${res.status}`);
      if (!/html/i.test(res.headers.get("content-type") ?? "")) throw new Error("Lenken er ikke en nettside");

      // Les bare starten av siden – metadataene ligger i <head>.
      const reader = res.body?.getReader();
      if (!reader) throw new Error("Tomt svar");
      const chunks: Uint8Array[] = [];
      let size = 0;
      while (size < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.length;
      }
      reader.cancel().catch(() => {});
      const html = new TextDecoder("utf-8").decode(Buffer.concat(chunks));
      return parsePreview(html, url.toString());
    }
    throw new Error("For mange videresendinger");
  } finally {
    clearTimeout(timer);
  }
}
