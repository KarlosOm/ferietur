"use client";

import { useState, type FormEvent } from "react";
import { timeAgo } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import type { Comment } from "@/lib/types";
import { useRows } from "@/lib/useRows";
import { useApp } from "./AppContext";
import { ErrorNote } from "./ui";

/** Kommentartråd. houseId = null er den generelle diskusjonen. */
export default function CommentThread({ houseId, placeholder }: { houseId: string | null; placeholder?: string }) {
  const { userId, nameOf, isOrganizer, previousVisit } = useApp();
  const { rows, reload } = useRows<Comment>("comments", "created_at");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const comments = rows.filter((c) => c.house_id === houseId);

  async function send(e: FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setBusy(true);
    const { error } = await supabase.from("comments").insert({ user_id: userId, house_id: houseId, body: text });
    setBusy(false);
    if (error) setError("Kunne ikke sende: " + error.message);
    else {
      setBody("");
      setError(null);
      reload();
    }
  }

  async function remove(id: string) {
    if (!confirm("Slette kommentaren?")) return;
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) setError(error.message);
    else reload();
  }

  return (
    <div>
      <ul className="space-y-3">
        {comments.length === 0 && <li className="text-sm text-muted">Ingen kommentarer ennå – skriv den første.</li>}
        {comments.map((c) => (
          <li key={c.id} className={`rounded-sm border px-3 py-2 ${c.user_id === userId ? "border-terra/30 bg-terra/5" : "border-line bg-paper"}`}>
            <div className="flex items-baseline justify-between gap-2 text-xs text-muted">
              <span>
                <b className="text-ink">{nameOf(c.user_id)}</b> · {timeAgo(c.created_at)}
                {c.user_id !== userId && c.created_at > previousVisit && <span className="ml-2 rounded-full bg-terra px-1.5 py-0.5 text-[10px] font-medium text-paper">ny</span>}
              </span>
              {(c.user_id === userId || isOrganizer) && (
                <button onClick={() => remove(c.id)} className="hover:text-terra" aria-label="Slett kommentar">
                  Slett
                </button>
              )}
            </div>
            <p className="mt-1 text-sm break-words whitespace-pre-wrap">{c.body}</p>
          </li>
        ))}
      </ul>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <textarea
          className="input min-h-[44px] flex-1"
          rows={2}
          maxLength={4000}
          placeholder={placeholder ?? "Skriv en kommentar …"}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <button className="btn btn-primary self-end" disabled={busy || !body.trim()}>
          Send
        </button>
      </form>
      <ErrorNote message={error} />
    </div>
  );
}
