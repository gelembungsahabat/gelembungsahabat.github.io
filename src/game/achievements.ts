// Tiny achievement system: a fixed catalogue, persisted in localStorage,
// broadcast through a window CustomEvent so any component can unlock one.

export type AchievementDef = { title: string; desc: string };

// Only in-world actions count: reading the portfolio never triggers a popup.
export const ACHIEVEMENTS = {
  spawn: { title: "Player Joined", desc: "Started the mini-game" },
  "touch-grass": { title: "Touch Grass", desc: "Took a walk outside" },
  "first-block": { title: "Hands-On", desc: "Mined your first block" },
  "first-ore": { title: "Skill Ore", desc: "Dug up a skill from the ground" },
  "full-stack": { title: "Full Stack", desc: "Found ore from all 4 skill groups" },
  architect: { title: "Architect", desc: "Placed a block in the world" },
} satisfies Record<string, AchievementDef>;

export type AchievementId = keyof typeof ACHIEVEMENTS;

export const ACHIEVEMENT_IDS = Object.keys(ACHIEVEMENTS) as AchievementId[];

const STORAGE_KEY = "wildan.achievements.v1";
const EVENT = "game:achievement";

let cache: Set<AchievementId> | null = null;

function load(): Set<AchievementId> {
  if (cache) return cache;
  cache = new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) for (const id of JSON.parse(raw)) if (id in ACHIEVEMENTS) cache.add(id);
  } catch {
    /* storage unavailable: keep in-memory only */
  }
  return cache;
}

export function getUnlocked(): Set<AchievementId> {
  if (typeof window === "undefined") return new Set();
  return new Set(load());
}

export function isUnlocked(id: AchievementId): boolean {
  return typeof window !== "undefined" && load().has(id);
}

export function unlock(id: AchievementId): void {
  if (typeof window === "undefined") return;
  const set = load();
  if (set.has(id)) return;
  set.add(id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent<AchievementId>(EVENT, { detail: id }));
}

export function onUnlock(cb: (id: AchievementId) => void): () => void {
  const handler = (e: Event) => cb((e as CustomEvent<AchievementId>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
