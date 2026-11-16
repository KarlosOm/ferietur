"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/components/AppContext";
import { ErrorNote, PageTitle } from "@/components/ui";
import { averageWeights } from "@/lib/scoring";
import { supabase } from "@/lib/supabase";
import type { Criterion, Weight } from "@/lib/types";
import { useRows } from "@/lib/useRows";

const LABELS = ["Uviktig", "Litt", "Noe", "Viktig", "Veldig viktig", "Må ha"];

export default function PrioriteringerPage() {
  const { userId, profiles } = useApp();
  const criteria = useRows<Criterion>("criteria", "sort");
  const weights = useRows<Weight>("criteria_weights");
  const [error, setError] = useState<string | null>(null);

  const mine = useMemo(() => new Map(weights.rows.filter((w) => w.user_id === userId).map((w) => [w.criterion_id, w.weight])), [weights.rows, userId]);
  const avg = useMemo(() => averageWeights(criteria.rows, weights.rows), [criteria.rows, weights.rows]);
  const answered = new Set(weights.rows.map((w) => w.user_id)).size;
  const ranked = [...criteria.rows].sort((a, b) => (avg.get(b.id) ?? 0) - (avg.get(a.id) ?? 0));

  async function setWeight(criterionId: string, weight: number) {
    weights.setRows((prev) => [...prev.filter((w) => !(w.user_id === userId && w.criterion_id === criterionId)), { user_id: userId, criterion_id: criterionId, weight }]);
    const { error } = await supabase.from("criteria_weights").upsert({ user_id: userId, criterion_id: criterionId, weight });
    if (error) {
      setError("Kunne ikke lagre: " + error.message);
      weights.reload();
    }
  }

  return (
    <>
      <PageTitle eyebrow="Prioriteringer" title="Hva er viktig?" intro="Si hvor mye hver kvalitet betyr for deg. Gruppens snitt brukes til å regne ut gruppescoren for hvert hus." />
      <ErrorNote message={error} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 text-[22px]">Dine prioriteringer</h2>
          <ul className="space-y-4">
            {criteria.rows.map((c) => {
              const w = mine.get(c.id);
              return (
                <li key={c.id}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-muted">{w == null ? "Ikke svart" : LABELS[w]}</span>
                  </div>
                  <div className="mt-1 grid grid-cols-6 gap-1">
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        onClick={() => setWeight(c.id, n)}
                        aria-label={`${c.name}: ${LABELS[n]}`}
                        className={`h-9 rounded-[10px] text-sm font-semibold transition-[background-color,color,transform] duration-150 active:scale-90 ${w != null && n <= w ? "bg-terra text-white" : "bg-black/[0.05] text-muted hover:bg-black/[0.08]"} ${w === n ? "ring-2 ring-terra/30 ring-offset-1" : ""}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card self-start">
          <h2 className="text-[22px]">Gruppen samlet</h2>
          <p className="mb-3 text-sm text-muted">{answered} av {profiles.length} har svart.</p>
          <ul className="space-y-2">
            {ranked.map((c) => {
              const a = avg.get(c.id);
              return (
                <li key={c.id} className="text-sm">
                  <div className="flex justify-between">
                    <span>{c.name}</span>
                    <span className="font-medium">{a == null ? "–" : a.toFixed(1)}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-line">
                    <div className="h-2 rounded-full bg-olive" style={{ width: `${((a ?? 0) / 5) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </>
  );
}
