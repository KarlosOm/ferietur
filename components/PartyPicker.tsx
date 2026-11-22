"use client";

import { useState } from "react";
import { hostIdOf, joinNames, partyMembers } from "@/lib/party";
import type { Profile } from "@/lib/types";

/**
 * Hvem man reiser med: null = ingen, "" = krysset av, men ikke valgt person ennå,
 * ellers id-en til den man blir koblet sammen med.
 */
export type PartyValue = string | null;

/**
 * «Jeg reiser med noen som allerede er påmeldt» – kryss av, og velg personen fra listen
 * over alle påmeldte. Dere vises da som et par i deltageroversikten.
 */
export default function PartyPicker({
  me,
  profiles,
  value,
  onChange,
}: {
  me: string;
  profiles: Profile[];
  value: PartyValue;
  onChange: (v: PartyValue) => void;
}) {
  const people = profiles.filter((p) => p.id !== me && p.name.trim());
  const others = profiles.filter((p) => p.id !== me);
  const checked = value != null;
  // Hvem man trykket på (kan være en som selv reiser med noen – da kobles man til det samme følget).
  const [picked, setPicked] = useState<string | null>(null);
  const first = (name: string) => name.split(" ")[0];

  return (
    <div className="space-y-2">
      <label
        className={`flex cursor-pointer items-start gap-3 rounded-sm border px-4 py-3.5 transition-[border-color,box-shadow] duration-150 ${
          checked ? "border-terra ring-1 ring-terra" : "border-black/10 hover:border-black/20"
        } ${people.length === 0 ? "cursor-not-allowed opacity-50" : ""}`}
      >
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0"
          disabled={people.length === 0}
          checked={checked}
          onChange={(e) => {
            setPicked(null);
            onChange(e.target.checked ? "" : null);
          }}
        />
        <span>
          <span className="block font-medium">Jeg reiser med noen som allerede er påmeldt</span>
          <span className="block text-sm text-muted">
            {people.length
              ? "F.eks. kjæresten din som meldte seg på først. Da vises dere som et par."
              : "Ingen andre har meldt seg på ennå. Du kan krysse av senere under Min profil."}
          </span>
        </span>
      </label>

      {checked && people.length > 0 && (
        <div className="animate-enter space-y-1.5" role="radiogroup" aria-label="Hvem reiser du med">
          {people.map((p) => {
            const hostId = hostIdOf(p, others);
            const selected = picked ? picked === p.id && value === hostId : value === p.id;
            const host = hostId !== p.id ? profiles.find((h) => h.id === hostId) : null;
            const with_ = partyMembers(profiles, p.id).filter((m) => m.id !== me && m.name.trim());
            const note = host ? `Reiser med ${first(host.name)}` : with_.length ? `Reiser med ${joinNames(with_.map((m) => first(m.name)))}` : "Påmeldt";
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setPicked(p.id);
                  onChange(hostId);
                }}
                className={`flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.985] ${
                  selected ? "bg-terra/[0.08] ring-1 ring-terra" : "bg-black/[0.04] hover:bg-black/[0.07]"
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#a5a5ab] to-[#86868b] text-sm font-semibold text-white">
                  {p.name.trim().slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block truncate text-[13px] text-muted">{note}</span>
                </span>
                <span
                  aria-hidden
                  className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
                    selected ? "bg-terra text-white" : "border-[1.5px] border-black/20"
                  }`}
                >
                  {selected && (
                    <svg viewBox="0 0 12 12" className="h-3 w-3">
                      <path d="m2.5 6.2 2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
