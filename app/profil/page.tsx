"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "@/components/AppContext";
import PartyPicker, { type PartyValue } from "@/components/PartyPicker";
import { ErrorNote, PageTitle } from "@/components/ui";
import { partyMembers } from "@/lib/party";
import { supabase } from "@/lib/supabase";

export default function ProfilPage() {
  const { profile, profiles, nameOf } = useApp();
  const [name, setName] = useState(profile.name);
  const [party, setParty] = useState<PartyValue>({ partyOf: profile.party_of, adults: profile.adults, children: profile.children });
  const [notify, setNotify] = useState(profile.notify);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const members = partyMembers(profiles, profile.id);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Navn kan ikke være tomt.");
    if (party.partyOf && members.length) {
      return setError(`${members.map((m) => m.name).join(" og ")} er med i følget ditt. De må velge noe annet før du kan bli med i et annet følge.`);
    }
    const { error } = await supabase
      .from("profiles")
      .update({ name: name.trim(), party_of: party.partyOf, adults: party.adults, children: party.children, notify })
      .eq("id", profile.id);
    setError(error?.message ?? null);
    setSaved(!error);
  }

  return (
    <>
      <PageTitle eyebrow="Deg" title="Min profil" />
      <form
        onSubmit={submit}
        className="card max-w-lg space-y-5 md:p-8"
        onChange={() => setSaved(false)}
        onClick={() => setSaved(false)}
      >
        <p className="text-sm text-muted">Innlogget som {profile.email}</p>
        <div>
          <label className="label" htmlFor="name">Navn</label>
          <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <PartyPicker me={profile.id} profiles={profiles} value={party} onChange={setParty} />
        {members.length > 0 && (
          <p className="border-l-2 border-olive bg-olive/[0.07] px-4 py-2.5 text-sm text-olive">
            Med i følget ditt: {members.map((m) => nameOf(m.id)).join(", ")}. Husk å telle dem med i antallet over.
          </p>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-ink" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Send meg e-post om nye hus, frister og avgjørelser
        </label>
        <ErrorNote message={error} />
        <div className="flex items-center gap-3">
          <button className="btn btn-primary">Lagre</button>
          {saved && <span className="text-sm text-olive">Lagret</span>}
        </div>
      </form>
      <button className="btn mt-8" onClick={() => supabase.auth.signOut()}>Logg ut</button>
    </>
  );
}
