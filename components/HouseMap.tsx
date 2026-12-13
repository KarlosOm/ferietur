"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapHouse = {
  id: string;
  /** Nummeret huset har i listen, vises i nålen. */
  n: number;
  name: string;
  location: string | null;
  lat: number;
  lng: number;
  proposer: string;
  chosen: boolean;
  image: string | null;
  price: string | null;
};

/** Midt i Italia – brukes før noen hus har koordinater. */
const ITALY: [number, number] = [42.6, 12.6];

export default function HouseMap({
  houses,
  activeId,
  onSelect,
  onPick,
  className = "h-[380px] md:h-[460px]",
}: {
  houses: MapHouse[];
  activeId?: string | null;
  onSelect?: (id: string) => void;
  /** Gjør kartet klikkbart: kalles med punktet man klikket på. */
  onPick?: (lat: number, lng: number) => void;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const select = useRef(onSelect);
  const pick = useRef(onPick);
  const active = useRef(activeId);
  useEffect(() => {
    active.current = activeId;
  }, [activeId]);
  useEffect(() => {
    select.current = onSelect;
    pick.current = onPick;
  }, [onSelect, onPick]);

  // Leaflet bruker window, så det lastes først i nettleseren.
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const key = houses.map((h) => `${h.id}:${h.lat},${h.lng}:${h.n}:${h.chosen}:${h.name}:${h.proposer}`).join("|");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = leaflet.current ?? (await import("leaflet")).default;
      leaflet.current = L;
      if (cancelled || !el.current) return;
      if (!map.current) {
        // Rullehjulet zoomer i kartet. På mobil: ikke ta over én-finger-sveip (siden skal kunne rulles forbi kartet), unntatt når man plasserer en nål.
        map.current = L.map(el.current, { scrollWheelZoom: true, dragging: !L.Browser.mobile || Boolean(pick.current), zoomControl: true, attributionControl: true }).setView(ITALY, 5);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(map.current);
        map.current.on("click", (e) => pick.current?.(e.latlng.lat, e.latlng.lng));
        if (pick.current) el.current.style.cursor = "crosshair";
      }
      const m = map.current;
      markers.current.forEach((mk) => mk.remove());
      markers.current.clear();

      for (const h of houses) {
        const icon = L.divIcon({
          className: "",
          html: `<span class="house-pin${h.chosen ? " is-chosen" : ""}${h.id === active.current ? " is-active" : ""}">${h.n}</span>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
          popupAnchor: [0, -16],
        });
        const marker = L.marker([h.lat, h.lng], { icon, title: h.name, riseOnHover: true }).addTo(m);
        if (!pick.current) marker.bindPopup(() => popup(h, select.current ? (id) => select.current?.(id) : undefined), { maxWidth: 240, minWidth: 200 });
        markers.current.set(h.id, marker);
      }

      if (houses.length === 1) m.setView([houses[0].lat, houses[0].lng], pick.current ? Math.max(m.getZoom(), 10) : 9, { animate: false });
      else if (houses.length > 1) m.fitBounds(L.latLngBounds(houses.map((h) => [h.lat, h.lng])), { padding: [40, 40], maxZoom: 9, animate: false });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` fanger opp endringer i husene
  }, [key]);

  // Fremhev valgt hus
  useEffect(() => {
    markers.current.forEach((mk, id) => {
      const pin = mk.getElement()?.querySelector(".house-pin");
      pin?.classList.toggle("is-active", id === activeId);
      if (id === activeId) mk.setZIndexOffset(1000);
      else mk.setZIndexOffset(0);
    });
  }, [activeId, key]);

  useEffect(
    () => () => {
      const m = map.current;
      if (!m) return;
      // En zoom-animasjon som avsluttes etter at kartet er fjernet, krasjer i Leaflet – stopp den først.
      m.stop();
      (m as unknown as { _onZoomTransitionEnd: () => void })._onZoomTransitionEnd = () => {};
      m.off();
      m.remove();
      map.current = null;
    },
    [],
  );

  return <div ref={el} className={`relative isolate z-0 w-full overflow-hidden rounded-md shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_6px_24px_-8px_rgba(0,0,0,0.12)] ${className}`} />;
}

function popup(h: MapHouse, onSelect?: (id: string) => void): HTMLElement {
  // Bygges med textContent – husnavn og navn er brukerinnhold.
  const root = document.createElement("div");
  root.style.cssText = "font-family:var(--font-sans);color:var(--color-ink)";
  if (h.image) {
    const img = document.createElement("img");
    img.src = h.image;
    img.alt = "";
    img.referrerPolicy = "no-referrer";
    img.style.cssText = "width:100%;height:96px;object-fit:cover;border-radius:10px;margin-bottom:8px";
    root.appendChild(img);
  }
  const title = document.createElement("div");
  title.textContent = h.name;
  title.style.cssText = "font-family:var(--font-serif);font-size:16px;font-weight:600;letter-spacing:-0.015em;line-height:1.25";
  root.appendChild(title);
  const meta = document.createElement("div");
  meta.textContent = [h.location, h.price].filter(Boolean).join(" · ");
  meta.style.cssText = "font-size:12px;color:var(--color-muted);margin-top:2px";
  root.appendChild(meta);
  const by = document.createElement("div");
  by.textContent = `Foreslått av ${h.proposer}`;
  by.style.cssText = "font-size:12px;font-weight:500;color:#bf4800;margin-top:8px";
  root.appendChild(by);
  if (onSelect) {
    const btn = document.createElement("button");
    btn.type = "button";

    btn.style.cssText = "margin-top:10px;width:100%;font-size:14px;font-weight:500;color:#fff;background:var(--color-terra);border:0;border-radius:9999px;padding:8px 12px;cursor:pointer";
    btn.textContent = "Se huset";
    btn.onclick = () => onSelect(h.id);
    root.appendChild(btn);
  }
  return root;
}
