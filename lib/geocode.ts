"use client";

import { supabase } from "./supabase";

export type Place = { lat: number; lng: number; label: string };

const cache = new Map<string, Promise<Place | null>>();
let queue: Promise<unknown> = Promise.resolve();

/**
 * Slår opp koordinater for et stedsnavn via /api/sted. Svarene huskes, og oppslagene
 * tas ett om gangen med litt pause (OpenStreetMap tillater ca. ett oppslag i sekundet).
 */
export function geocode(query: string): Promise<Place | null> {
  const q = query.trim();
  if (q.length < 2) return Promise.resolve(null);
  const hit = cache.get(q.toLowerCase());
  if (hit) return hit;
  const job = queue.then(async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/sted", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ query: q }),
      });
      const info = (await res.json()) as { found?: boolean; lat?: number; lng?: number; label?: string };
      if (!res.ok || !info.found || info.lat == null || info.lng == null) return null;
      return { lat: info.lat, lng: info.lng, label: info.label ?? q };
    } catch {
      return null;
    } finally {
      await new Promise((r) => setTimeout(r, 1100));
    }
  });
  queue = job;
  const result = job.then((p) => {
    if (!p) cache.delete(q.toLowerCase()); // prøv igjen neste gang
    return p;
  });
  cache.set(q.toLowerCase(), result);
  return result;
}
