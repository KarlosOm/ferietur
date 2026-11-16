"use client";

import { describeParty, partyHosts, partyMembers } from "@/lib/party";
import type { Profile } from "@/lib/types";

export type PartyValue = { partyOf: string | null; adults: number; children: number };

/**
 * «Hvem reiser du med?» – enten eget følge (antall voksne og barn),
 * eller med i følget til en som allerede er påmeldt (f.eks. kjæresten).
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
  const hosts = partyHosts(profiles, me);
  const joining = value.partyOf != null;
  const host = profiles.find((p) => p.id === value.partyOf);
  // Hvor mange følget til verten blir med meg – advar om verten har oppgitt for få.
  const othersInHost = host ? partyMembers(profiles, host.id).filter((p) => p.id !== me).length : 0;
  const tooSmall = host && host.adults + host.children < othersInHost + 2;

  return (
    <fieldset className="space-y-2">
      <legend className="label">Hvem reiser du med?</legend>

      <Option checked={!joining} onSelect={() => onChange({ partyOf: null, adults: Math.max(1, value.adults), children: value.children })}>
        <span className="font-medium">Jeg har mitt eget følge</span>
        <span className="block text-sm text-muted">Oppgi hvor mange du har med deg, inkludert deg selv.</span>
        {!joining && (
          <div className="mt-3 grid grid-cols-2 gap-3" onClick={(e) => e.stopPropagation()}>
            <Stepper label="Voksne" value={value.adults} min={1} onChange={(adults) => onChange({ ...value, adults })} />
            <Stepper label="Barn" value={value.children} min={0} onChange={(children) => onChange({ ...value, children })} />
          </div>
        )}
      </Option>

      <Option
        checked={joining}
        disabled={hosts.length === 0}
        onSelect={() => hosts.length && onChange({ partyOf: value.partyOf ?? hosts[0].id, adults: 0, children: 0 })}
      >
        <span className="font-medium">Jeg er med i følget til en annen</span>
        <span className="block text-sm text-muted">
          {hosts.length
            ? "F.eks. kjæresten din som allerede har meldt dere på – da telles dere ikke dobbelt."
            : "Ingen andre har meldt seg på ennå. Velg eget følge nå – du kan bytte senere under Min profil."}
        </span>
        {joining && (
          <div className="mt-3" onClick={(e) => e.stopPropagation()}>
            <select
              aria-label="Følget du er med i"
              className="input"
              value={value.partyOf ?? ""}
              onChange={(e) => onChange({ partyOf: e.target.value, adults: 0, children: 0 })}
            >
              {hosts.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} · {describeParty(h)}
                </option>
              ))}
            </select>
            {host && tooSmall && (
              <p className="mt-2 text-sm text-[#8a4b00]">
                {host.name} har oppgitt {describeParty(host)}. Du telles med uansett, men be gjerne {host.name.split(" ")[0]} oppdatere antallet under Min profil.
              </p>
            )}
          </div>
        )}
      </Option>
    </fieldset>
  );
}

function Option({
  checked,
  disabled,
  onSelect,
  children,
}: {
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      role="radio"
      aria-checked={checked}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onClick={() => !disabled && onSelect()}
      onKeyDown={(e) => {
        if (!disabled && (e.key === " " || e.key === "Enter") && e.target === e.currentTarget) {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`relative cursor-pointer rounded-sm border py-3.5 pr-4 pl-11 text-left transition-[border-color,background-color,box-shadow] duration-150 outline-none ${
        checked ? "border-terra bg-paper ring-1 ring-terra" : "border-black/10 bg-paper/70 hover:border-black/20"
      } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <span
        className={`absolute top-4 left-4 flex h-[18px] w-[18px] items-center justify-center rounded-full transition-colors duration-150 ${checked ? "bg-terra" : "border-[1.5px] border-black/25"}`}
      >
        {checked && <span className="h-[7px] w-[7px] rounded-full bg-white" />}
      </span>
      {children}
    </div>
  );
}

function Stepper({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.min(20, Math.max(min, v)));
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center rounded-sm bg-black/[0.05]">
        <button type="button" aria-label={`Færre ${label.toLowerCase()}`} className="h-11 w-11 rounded-sm text-xl text-terra transition-[transform,opacity] duration-100 active:scale-90 active:opacity-60 disabled:text-muted/40" disabled={value <= min} onClick={() => set(value - 1)}>
          −
        </button>
        <span className="flex-1 text-center text-[17px] font-medium tabular-nums" aria-live="polite">
          {value}
        </span>
        <button type="button" aria-label={`Flere ${label.toLowerCase()}`} className="h-11 w-11 rounded-sm text-xl text-terra transition-[transform,opacity] duration-100 active:scale-90 active:opacity-60 disabled:text-muted/40" disabled={value >= 20} onClick={() => set(value + 1)}>
          +
        </button>
      </div>
    </div>
  );
}
