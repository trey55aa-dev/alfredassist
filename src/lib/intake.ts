// Daily intake trackers — water and protein shakes. A real daily need kept in
// one place instead of a second app. Each tap logs one entry; the vessel fills
// toward the day's goal and resets with the date.
//
// Stored as an append-only array of entries (like wins) so cross-device sync is
// lossless: both devices' taps union-merge, nothing is clobbered. Goals live in
// a tiny separate object (last-write-wins — they rarely change).

import { useSyncExternalStore } from "react";
import { todayKey } from "./alfred";

export type IntakeKind = "water" | "protein";

export interface IntakeEntry {
  id: string;
  kind: IntakeKind;
  /** YYYY-MM-DD of the day this belongs to. */
  date: string;
  /** Epoch ms logged. */
  at: number;
}

export interface IntakeGoals {
  water: number;
  protein: number;
}

const KEY = "alfred.intake";
const GOALS_KEY = "alfred.intakeGoals";
export const INTAKE_CHANGED = "alfred.intake:changed";

export const DEFAULT_GOALS: IntakeGoals = { water: 8, protein: 2 };

/* ---------- entries ---------- */

export function getEntries(): IntakeEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as IntakeEntry[]) : [];
  } catch {
    return [];
  }
}

function writeEntries(entries: IntakeEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    /* quota */
  }
  window.dispatchEvent(new Event(INTAKE_CHANGED));
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `in_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Log one unit (a glass of water / a shake) for today. */
export function addIntake(kind: IntakeKind, date = todayKey()): void {
  writeEntries([...getEntries(), { id: newId(), kind, date, at: Date.now() }]);
}

/** Remove the most recent unit of a kind on a day (the undo of a tap). */
export function removeIntake(kind: IntakeKind, date = todayKey()): void {
  const all = getEntries();
  // find the last entry matching kind+date
  let idx = -1;
  for (let i = all.length - 1; i >= 0; i--) {
    if (all[i].kind === kind && all[i].date === date) { idx = i; break; }
  }
  if (idx === -1) return;
  writeEntries(all.filter((_, i) => i !== idx));
}

/** Count of a kind on a given day. */
export function countOn(entries: IntakeEntry[], kind: IntakeKind, date = todayKey()): number {
  return entries.reduce((n, e) => (e.kind === kind && e.date === date ? n + 1 : n), 0);
}

/* ---------- goals ---------- */

export function getGoals(): IntakeGoals {
  if (typeof window === "undefined") return { ...DEFAULT_GOALS };
  try {
    const raw = localStorage.getItem(GOALS_KEY);
    if (!raw) return { ...DEFAULT_GOALS };
    const parsed = JSON.parse(raw) as Partial<IntakeGoals>;
    return {
      water: Math.max(1, Math.min(30, parsed.water ?? DEFAULT_GOALS.water)),
      protein: Math.max(1, Math.min(15, parsed.protein ?? DEFAULT_GOALS.protein)),
    };
  } catch {
    return { ...DEFAULT_GOALS };
  }
}

export function setGoal(kind: IntakeKind, value: number): void {
  const cur = getGoals();
  const cap = kind === "water" ? 30 : 15;
  const next = { ...cur, [kind]: Math.max(1, Math.min(cap, Math.round(value))) };
  try {
    localStorage.setItem(GOALS_KEY, JSON.stringify(next));
  } catch {
    /* quota */
  }
  window.dispatchEvent(new Event(INTAKE_CHANGED));
}

/* ---------- reactive stores (mirror wins.ts) ---------- */

function subscribe(cb: () => void): () => void {
  window.addEventListener(INTAKE_CHANGED, cb);
  window.addEventListener("storage", cb);
  window.addEventListener(`alfred.ls:${KEY}`, cb);
  window.addEventListener(`alfred.ls:${GOALS_KEY}`, cb);
  return () => {
    window.removeEventListener(INTAKE_CHANGED, cb);
    window.removeEventListener("storage", cb);
    window.removeEventListener(`alfred.ls:${KEY}`, cb);
    window.removeEventListener(`alfred.ls:${GOALS_KEY}`, cb);
  };
}

let cachedRaw: string | null = null;
let cachedEntries: IntakeEntry[] = [];
function entriesSnapshot(): IntakeEntry[] {
  const raw = typeof window === "undefined" ? null : localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedEntries = getEntries();
  }
  return cachedEntries;
}

let cachedGoalsRaw: string | null = null;
let cachedGoals: IntakeGoals = { ...DEFAULT_GOALS };
function goalsSnapshot(): IntakeGoals {
  const raw = typeof window === "undefined" ? null : localStorage.getItem(GOALS_KEY);
  if (raw !== cachedGoalsRaw) {
    cachedGoalsRaw = raw;
    cachedGoals = getGoals();
  }
  return cachedGoals;
}

export function useIntake(): IntakeEntry[] {
  return useSyncExternalStore(subscribe, entriesSnapshot, () => []);
}

export function useIntakeGoals(): IntakeGoals {
  return useSyncExternalStore(subscribe, goalsSnapshot, () => ({ ...DEFAULT_GOALS }));
}
