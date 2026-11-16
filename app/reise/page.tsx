"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useApp } from "@/components/AppContext";
import { Empty, ErrorNote, PageTitle } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import type { House, Room, TravelPlan } from "@/lib/types";
import { useRows } from "@/lib/useRows";

const EMPTY = { from_place: "", arrival: "", departure: "", flight_info: "", has_car: false, free_seats: 0, note: "" };

export default function ReisePage() {
  const { userId, profiles, nameOf, settings } = useApp();
  const plans = useRows<TravelPlan>("travel_plans");
  const rooms = useRows<Room>("rooms", "name");
  const houses = useRows<House>("houses", "name");
  const [f, setF] = useState(EMPTY);
  const [loadedOwn, setLoadedOwn] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [houseId, setHouseId] = useState<string | null>(null);
  const [roomName, setRoomName] = useState("");
  const [roomBeds, setRoomBeds] = useState(2);

  useEffect(() => {
    if (loadedOwn || plans.loading) return;
    const own = plans.rows.find((p) => p.user_id === userId);
    if (own)
      setF({
        from_place: own.from_place ?? "",
        arrival: own.arrival ?? "",
        departure: own.departure ?? "",
        flight_info: own.flight_info ?? "",
        has_car: own.has_car,
        free_seats: own.free_seats,
        note: own.note ?? "",
      });
    setLoadedOwn(true);
  }, [plans.rows, plans.loading, loadedOwn, userId]);

  const activeHouse = houseId ?? settings.chosen_house ?? null;
  const houseRooms = rooms.rows.filter((r) => r.house_id === activeHouse);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const t = (s: string) => s.trim() || null;
    const { error } = await supabase.from("travel_plans").upsert({
      user_id: userId,
      from_place: t(f.from_place),
      arrival: t(f.arrival),
      departure: t(f.departure),
      flight_info: t(f.flight_info),
      has_car: f.has_car,
      free_seats: f.has_car ? f.free_seats : 0,
      note: t(f.note),
    });
    setError(error?.message ?? null);
    setSaved(!error);
    plans.reload();
  }

  async function addRoom(e: FormEvent) {
    e.preventDefault();
    if (!activeHouse || !roomName.trim()) return;
    const { error } = await supabase.from("rooms").insert({ house_id: activeHouse, name: roomName.trim(), beds: roomBeds });
    setError(error?.message ?? null);
    if (!error) setRoomName("");
    rooms.reload();
  }

  async function toggleRoom(room: Room) {
    const inRoom = room.occupant_ids.includes(userId);
    // Vis flyttingen med en gang (man står bare på ett rom per hus).
    rooms.setRows((prev) =>
      prev.map((r) =>
        r.id === room.id
          ? { ...r, occupant_ids: inRoom ? r.occupant_ids.filter((id) => id !== userId) : [...r.occupant_ids, userId] }
          : r.house_id === room.house_id
            ? { ...r, occupant_ids: r.occupant_ids.filter((id) => id !== userId) }
            : r,
      ),
    );
    // Man kan bare stå på ett rom per hus
    for (const other of houseRooms) {
      if (other.id !== room.id && other.occupant_ids.includes(userId)) {
        await supabase.from("rooms").update({ occupant_ids: other.occupant_ids.filter((id) => id !== userId) }).eq("id", other.id);
      }
    }
    const occupant_ids = inRoom ? room.occupant_ids.filter((id) => id !== userId) : [...room.occupant_ids, userId];
    const { error } = await supabase.from("rooms").update({ occupant_ids }).eq("id", room.id);
    setError(error?.message ?? null);
    rooms.reload();
  }

  async function removeRoom(room: Room) {
    if (!confirm(`Fjerne rommet «${room.name}»?`)) return;
    const { error } = await supabase.from("rooms").delete().eq("id", room.id);
    setError(error?.message ?? null);
    rooms.reload();
  }

  const input = (key: "from_place" | "arrival" | "departure" | "flight_info", label: string, placeholder: string) => (
    <div>
      <label className="label" htmlFor={key}>{label}</label>
      <input id={key} className="input" placeholder={placeholder} value={f[key]} onChange={(e) => { setF({ ...f, [key]: e.target.value }); setSaved(false); }} />
    </div>
  );
  const withPlan = plans.rows.filter((p) => profiles.some((x) => x.id === p.user_id));
  const seats = withPlan.reduce((n, p) => n + (p.has_car ? p.free_seats : 0), 0);

  return (
    <>
      <PageTitle eyebrow="Logistikk" title="Reise og rom" intro="Del reiseplanen din så vi kan samkjøre fra flyplassen, og fordel rommene i huset." />
      <ErrorNote message={error} />
      <div className="mt-2 grid gap-4 md:grid-cols-2">
        <form onSubmit={submit} className="card space-y-3 self-start">
          <h2 className="text-[22px]">Min reise</h2>
          {input("from_place", "Reiser fra", "Oslo, Bergen …")}
          <div className="grid grid-cols-2 gap-3">
            {input("arrival", "Ankomst", "12. juli kl. 14:30")}
            {input("departure", "Hjemreise", "19. juli kl. 11:00")}
          </div>
          {input("flight_info", "Fly / flyplass", "SK4711 til Roma Fiumicino")}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-terra" checked={f.has_car} onChange={(e) => { setF({ ...f, has_car: e.target.checked }); setSaved(false); }} />
            Jeg har (leie)bil
          </label>
          {f.has_car && (
            <div>
              <label className="label" htmlFor="seats">Ledige seter</label>
              <input id="seats" type="number" min={0} max={8} className="input" value={f.free_seats} onChange={(e) => { setF({ ...f, free_seats: Number(e.target.value) }); setSaved(false); }} />
            </div>
          )}
          <div>
            <label className="label" htmlFor="note">Annet</label>
            <textarea id="note" rows={2} className="input" value={f.note} onChange={(e) => { setF({ ...f, note: e.target.value }); setSaved(false); }} />
          </div>
          <div className="flex items-center gap-3">
            <button className="btn btn-primary">Lagre</button>
            {saved && <span className="text-sm text-olive">Lagret ✓</span>}
          </div>
        </form>

        <section className="card self-start">
          <h2 className="text-[22px]">Alles reiseplaner</h2>
          <p className="mb-2 text-sm text-muted">{withPlan.length} av {profiles.length} har lagt inn · {seats} ledige bilseter</p>
          {withPlan.length === 0 ? (
            <p className="text-sm text-muted">Ingen har lagt inn reiseplan ennå.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {withPlan.map((p) => (
                <li key={p.user_id} className="py-2">
                  <p className="font-medium">{nameOf(p.user_id)}{p.from_place && <span className="font-normal text-muted"> · fra {p.from_place}</span>}</p>
                  {(p.arrival || p.departure) && <p>Ankomst {p.arrival || "?"} · retur {p.departure || "?"}</p>}
                  {p.flight_info && <p className="text-muted">{p.flight_info}</p>}
                  {p.has_car && <p>Har bil{p.free_seats > 0 && ` – ${p.free_seats} ledige seter`}</p>}
                  {p.note && <p className="text-muted">{p.note}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <h2 className="mt-8 mb-2 text-[22px] font-medium">Romfordeling</h2>
      {houses.rows.length === 0 ? (
        <Empty>Rom kan fordeles når det er lagt inn hus.</Empty>
      ) : (
        <>
          <label className="mb-3 flex items-center gap-2 text-sm text-muted">
            Hus
            <select className="input w-auto py-1" value={activeHouse ?? ""} onChange={(e) => setHouseId(e.target.value || null)}>
              <option value="">Velg hus</option>
              {houses.rows.map((h) => (
                <option key={h.id} value={h.id}>{h.name}{h.id === settings.chosen_house ? " (valgt)" : ""}</option>
              ))}
            </select>
          </label>
          {activeHouse && (
            <>
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {houseRooms.map((room) => {
                  const mine = room.occupant_ids.includes(userId);
                  return (
                    <div key={room.id} className={`card ${mine ? "border-terra" : ""}`}>
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-medium">{room.name}</h3>
                          <p className="text-xs text-muted">{room.beds} sengeplasser</p>
                        </div>
                        <button className="text-xs text-muted hover:text-danger" onClick={() => removeRoom(room)}>Fjern</button>
                      </div>
                      <p className="my-2 text-sm">{room.occupant_ids.map(nameOf).join(", ") || <span className="text-muted">Ledig</span>}</p>
                      <button className={`btn btn-small ${mine ? "" : "btn-primary"}`} onClick={() => toggleRoom(room)}>{mine ? "Forlat rommet" : "Ta dette rommet"}</button>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={addRoom} className="mt-3 flex flex-wrap items-end gap-2">
                <div>
                  <label className="label" htmlFor="roomName">Nytt rom</label>
                  <input id="roomName" className="input" placeholder="Soverom 1, dobbeltseng" value={roomName} onChange={(e) => setRoomName(e.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor="roomBeds">Sengeplasser</label>
                  <input id="roomBeds" type="number" min={1} max={10} className="input w-24" value={roomBeds} onChange={(e) => setRoomBeds(Number(e.target.value))} />
                </div>
                <button className="btn">Legg til rom</button>
              </form>
            </>
          )}
        </>
      )}
    </>
  );
}
