"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";

let channelCounter = 0;

/**
 * Henter alle rader i en tabell og holder dem oppdatert via Supabase Realtime.
 * Gruppen er liten (≤ 10), så vi laster hele tabellen på nytt ved hver endring.
 */
export function useRows<T>(table: string, orderBy?: string, ascending = true) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  const reload = useCallback(async () => {
    let q = supabase.from(table).select("*");
    if (orderBy) q = q.order(orderBy, { ascending });
    const { data, error } = await q;
    if (!alive.current) return;
    if (error) setError(error.message);
    else {
      setRows((data ?? []) as T[]);
      setError(null);
    }
    setLoading(false);
  }, [table, orderBy, ascending]);

  useEffect(() => {
    alive.current = true;
    // Første henting ved montering; setState skjer først etter at svaret har kommet.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
    const channel = supabase
      .channel(`rows-${table}-${++channelCounter}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, () => reload())
      .subscribe();
    return () => {
      alive.current = false;
      supabase.removeChannel(channel);
    };
  }, [table, reload]);

  return { rows, loading, error, reload, setRows };
}
