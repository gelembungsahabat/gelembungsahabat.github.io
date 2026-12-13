import type { OreColor } from "../../game/textures";
import type { PixelIconName } from "./pixel-icon";
import { skillsData } from "../../data";

type Meta = { color: OreColor; icon: PixelIconName; tree: string };

const BY_INDEX: Meta[] = [
  { color: "cyan", icon: "gem", tree: "Frontend" },
  { color: "gold", icon: "ingot", tree: "Backend" },
  { color: "red", icon: "hammer", tree: "Tooling" },
  { color: "purple", icon: "crystal", tree: "Concepts" },
];

/** Visual identity (ore colour + item sprite) for each skill category. */
export function categoryMeta(index: number): Meta {
  return BY_INDEX[index % BY_INDEX.length];
}

export const skillVeins = skillsData.map((cat, i) => ({
  color: categoryMeta(i).color,
  skills: cat.skills.map((s) => s.name),
}));
