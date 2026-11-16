"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "@/components/AppContext";
import { Empty, ErrorNote, PageTitle } from "@/components/ui";
import { formatDate, todayIso } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import type { Task } from "@/lib/types";
import { useRows } from "@/lib/useRows";

export default function OppgaverPage() {
  const { userId, profiles, nameOf, isOrganizer } = useApp();
  const tasks = useRows<Task>("tasks", "created_at");
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const today = todayIso();

  const sorted = [...tasks.rows].sort(
    (a, b) => Number(a.done) - Number(b.done) || (a.due ?? "9999").localeCompare(b.due ?? "9999"),
  );

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const { error } = await supabase.from("tasks").insert({ created_by: userId, title: title.trim(), assignee: assignee || null, due: due || null });
    setError(error?.message ?? null);
    if (!error) {
      setTitle("");
      setDue("");
      tasks.reload();
    }
  }

  async function update(id: string, patch: Partial<Task>) {
    tasks.setRows((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    const { error } = await supabase.from("tasks").update(patch).eq("id", id);
    setError(error?.message ?? null);
    if (error) tasks.reload();
  }

  async function remove(t: Task) {
    if (!confirm(`Slette oppgaven «${t.title}»?`)) return;
    const { error } = await supabase.from("tasks").delete().eq("id", t.id);
    setError(error?.message ?? null);
    tasks.reload();
  }

  return (
    <>
      <PageTitle eyebrow="Før avreise" title="Oppgaver" intro="Hvem gjør hva før avreise – bestille hus, leiebil, forsikring og sånt." />
      <ErrorNote message={error} />
      <form onSubmit={add} className="card mt-2 mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="title">Ny oppgave</label>
          <input id="title" className="input" required placeholder="Bestille leiebil" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="assignee">Ansvarlig</label>
          <select id="assignee" className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="">Ingen ennå</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>{nameOf(p.id)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="due">Frist</label>
          <input id="due" type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} />
        </div>
        <button className="btn btn-primary">Legg til</button>
      </form>

      {!tasks.loading && sorted.length === 0 && <Empty>Ingen oppgaver ennå.</Empty>}
      <ul className="space-y-2">
        {sorted.map((t) => (
          <li key={t.id} className={`card flex flex-wrap items-center gap-3 py-3 ${t.done ? "opacity-60" : ""}`}>
            <input type="checkbox" className="h-6 w-6 accent-olive" checked={t.done} onChange={(e) => update(t.id, { done: e.target.checked })} aria-label={`Ferdig: ${t.title}`} />
            <div className="min-w-0 flex-1">
              <p className={`font-medium ${t.done ? "line-through" : ""}`}>{t.title}</p>
              {t.due && (
                <p className={`text-xs ${!t.done && t.due < today ? "font-medium text-danger" : "text-muted"}`}>
                  Frist {formatDate(t.due)}{!t.done && t.due < today && " – over fristen"}
                </p>
              )}
            </div>
            <select className="input w-auto py-1 text-sm" value={t.assignee ?? ""} onChange={(e) => update(t.id, { assignee: e.target.value || null })} aria-label="Ansvarlig">
              <option value="">Ingen ansvarlig</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>{nameOf(p.id)}</option>
              ))}
            </select>
            {(t.created_by === userId || isOrganizer) && (
              <button className="text-xs text-muted hover:text-danger" onClick={() => remove(t)}>Slett</button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
