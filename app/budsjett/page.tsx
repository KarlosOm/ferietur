"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useApp } from "@/components/AppContext";
import { Empty, ErrorNote, PageTitle, kr } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import type { House } from "@/lib/types";
import { useRows } from "@/lib/useRows";

type Range = { min_amount: number | null; max_amount: number | null; n: number };

export default function BudsjettPage() {
  const { userId, headcount, profiles } = useApp();
  const houses = useRows<House>("houses", "price_week");
  const [amount, setAmount] = useState("");
  const [savedAmount, setSavedAmount] = useState<number | null>(null);
  const [range, setRange] = useState<Range | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    const [{ data: own }, { data: r }] = await Promise.all([
      supabase.from("budgets").select("max_per_person").eq("user_id", userId).maybeSingle(),
      supabase.rpc("budget_range"),
    ]);
    if (own) {
      setSavedAmount(Number(own.max_per_person));
      setAmount(String(own.max_per_person));
    }
    setRange((r?.[0] as Range) ?? null);
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- henting ved montering; setState skjer etter svaret
    load();
  }, [load]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount.replace(/\s/g, "").replace(",", "."));
    if (!amount.trim() || !Number.isFinite(value) || value < 0) return setError("Skriv inn et beløp i kroner.");
    const { error } = await supabase.from("budgets").upsert({ user_id: userId, max_per_person: value });
    setError(error?.message ?? null);
    if (!error) {
      setSaved(true);
      load();
    }
  }

  async function clear() {
    const { error } = await supabase.from("budgets").delete().eq("user_id", userId);
    setError(error?.message ?? null);
    if (!error) {
      setAmount("");
      setSavedAmount(null);
      load();
    }
  }

  const priced = houses.rows.filter((h) => h.price_week != null);

  return (
    <>
      <PageTitle eyebrow="Økonomi" title="Budsjett" intro="Hvor mye er du villig til å betale for huset, per person per uke? Svaret ditt er privat – gruppen ser bare laveste og høyeste beløp." />
      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={submit} className="card space-y-3 self-start">
          <h2 className="text-[22px]">Min maksgrense</h2>
          <div>
            <label className="label" htmlFor="amount">Maks per person per uke (kr)</label>
            <input id="amount" inputMode="decimal" className="input" placeholder="f.eks. 4000" value={amount} onChange={(e) => { setAmount(e.target.value); setSaved(false); }} />
          </div>
          <ErrorNote message={error} />
          <div className="flex items-center gap-2">
            <button className="btn btn-primary">Lagre</button>
            {savedAmount != null && <button type="button" className="btn" onClick={clear}>Fjern svaret mitt</button>}
            {saved && <span className="text-sm text-olive">Lagret ✓</span>}
          </div>
          <p className="text-xs text-muted">Privat: ingen andre – heller ikke arrangøren – kan se beløpet ditt.</p>
        </form>

        <div className="card self-start">
          <h2 className="text-[22px]">Gruppen</h2>
          <p className="text-sm text-muted">{range?.n ?? 0} av {profiles.length} har svart.</p>
          {range?.min_amount != null ? (
            <div className="mt-3 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-sm bg-black/[0.035] p-3">
                <p className="text-xs text-muted">Laveste grense</p>
                <p className="serif text-[26px]">{kr(range.min_amount)}</p>
              </div>
              <div className="rounded-sm bg-black/[0.035] p-3">
                <p className="text-xs text-muted">Høyeste grense</p>
                <p className="serif text-[26px]">{kr(range.max_amount)}</p>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm">Spennet vises når minst tre har svart, slik at ingen kan gjette hvem som har svart hva.</p>
          )}
        </div>
      </div>

      <h2 className="mt-8 mb-3 text-[22px] font-medium">Husene</h2>
      {priced.length === 0 ? (
        <Empty>Ingen hus med pris er lagt inn ennå.</Empty>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-2">Hus</th>
                <th className="px-4 py-2 text-right">Per uke</th>
                <th className="px-4 py-2 text-right">Per person ({headcount})</th>
                <th className="px-4 py-2">Mitt budsjett</th>
                <th className="px-4 py-2">Gruppen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {priced.map((h) => {
                const per = headcount ? h.price_week! / headcount : null;
                return (
                  <tr key={h.id}>
                    <td className="px-4 py-2 font-medium">{h.name}</td>
                    <td className="px-4 py-2 text-right">{kr(h.price_week)}</td>
                    <td className="px-4 py-2 text-right">{kr(per)}</td>
                    <td className="px-4 py-2">{per == null || savedAmount == null ? "–" : per <= savedAmount ? "Innenfor" : "Over"}</td>
                    <td className="px-4 py-2">{per == null || range?.min_amount == null ? "–" : per <= range.min_amount ? "Innenfor for alle" : "Over for noen"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-muted">Pris per person er ukeprisen delt på alle påmeldte, voksne og barn.</p>
    </>
  );
}
