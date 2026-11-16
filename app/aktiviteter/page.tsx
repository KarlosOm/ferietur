"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "@/components/AppContext";
import { Empty, ErrorNote, PageTitle } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import type { Activity, ActivityVote } from "@/lib/types";
import { useRows } from "@/lib/useRows";

export default function AktiviteterPage() {
  const { userId, nameOf, isOrganizer } = useApp();
  const activities = useRows<Activity>("activities", "created_at", false);
  const votes = useRows<ActivityVote>("activity_votes");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const list = activities.rows
    .map((a) => {
      const vs = votes.rows.filter((v) => v.activity_id === a.id);
      return { a, voters: vs.map((v) => v.user_id), mine: vs.some((v) => v.user_id === userId) };
    })
    .sort((x, y) => y.voters.length - x.voters.length);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const link = url.trim();
    if (link && !/^https?:\/\//i.test(link)) return setError("Lenken må starte med http:// eller https://");
    const { error } = await supabase.from("activities").insert({ created_by: userId, title: title.trim(), url: link || null, note: note.trim() || null });
    setError(error?.message ?? null);
    if (!error) {
      setTitle("");
      setUrl("");
      setNote("");
      activities.reload();
    }
  }

  async function toggle(id: string, mine: boolean) {
    // Vises med en gang; hentes på nytt bare om lagringen feiler.
    votes.setRows((prev) => (mine ? prev.filter((v) => !(v.activity_id === id && v.user_id === userId)) : [...prev, { activity_id: id, user_id: userId }]));
    const { error } = mine
      ? await supabase.from("activity_votes").delete().eq("activity_id", id).eq("user_id", userId)
      : await supabase.from("activity_votes").insert({ activity_id: id, user_id: userId });
    setError(error?.message ?? null);
    if (error) votes.reload();
  }

  async function remove(a: Activity) {
    if (!confirm(`Slette «${a.title}»?`)) return;
    const { error } = await supabase.from("activities").delete().eq("id", a.id);
    setError(error?.message ?? null);
    activities.reload();
  }

  return (
    <>
      <PageTitle eyebrow="Dolce far niente" title="Aktiviteter" intro="Utflukter, restauranter og ting vi har lyst til å gjøre. Gi tommel opp til det du vil være med på." />
      <ErrorNote message={error} />
      <div className="mt-2 grid gap-4 md:grid-cols-3">
        <div className="space-y-3 md:col-span-2">
          {!activities.loading && list.length === 0 && <Empty>Ingen forslag ennå. Vingård? Båttur? Pizzakurs?</Empty>}
          {list.map(({ a, voters, mine }) => (
            <div key={a.id} className="card flex gap-3">
              <button
                onClick={() => toggle(a.id, mine)}
                aria-pressed={mine}
                aria-label="Tommel opp"
                className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-[16px] text-sm font-semibold transition-[background-color,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-90 ${mine ? "bg-[#ff2d55] text-white" : "bg-black/[0.05] text-ink hover:bg-black/[0.08]"}`}
              >
                <span aria-hidden className="text-lg leading-none">♡</span>
                {voters.length}
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl">{a.title}</h2>
                {a.note && <p className="text-sm whitespace-pre-wrap">{a.note}</p>}
                <p className="mt-1 text-xs text-muted">
                  Foreslått av {nameOf(a.created_by)}
                  {voters.length > 0 && <> · Vil være med: {voters.map(nameOf).join(", ")}</>}
                </p>
                <div className="mt-1 flex gap-3 text-xs">
                  {a.url && /^https?:\/\//i.test(a.url) && (
                    <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-sea underline">Les mer ↗</a>
                  )}
                  {(a.created_by === userId || isOrganizer) && (
                    <button className="text-muted hover:text-danger" onClick={() => remove(a)}>Slett</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={add} className="card space-y-3 self-start">
          <h2 className="text-[22px]">Foreslå noe</h2>
          <input className="input" required placeholder="Hva?" aria-label="Tittel" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className="input" type="url" placeholder="Lenke (valgfritt)" aria-label="Lenke" value={url} onChange={(e) => setUrl(e.target.value)} />
          <textarea className="input" rows={2} placeholder="Litt mer om forslaget (valgfritt)" aria-label="Beskrivelse" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn-primary w-full">Legg til</button>
        </form>
      </div>
    </>
  );
}
