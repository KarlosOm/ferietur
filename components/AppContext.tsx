"use client";

import { createContext, useContext } from "react";
import type { Profile, Settings } from "@/lib/types";

export type AppState = {
  userId: string;
  profile: Profile;
  profiles: Profile[];
  settings: Settings;
  isOrganizer: boolean;
  /** Tidspunktet brukeren sist var innom før dette besøket – brukes til «nytt siden sist». */
  previousVisit: string;
  nameOf: (id: string | null | undefined) => string;
  headcount: number;
};

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp må brukes innenfor Shell");
  return ctx;
}
