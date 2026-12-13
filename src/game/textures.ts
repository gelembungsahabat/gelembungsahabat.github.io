// Procedural 16×16 pixel textures shared by the canvas world (drawn at
// runtime) and the page CSS (exported once as SVG by scripts/gen-textures.ts).
// Everything here is pure: no DOM access, so it runs in Node too.

export type TextureKind =
  | "grass_side"
  | "grass_top"
  | "dirt"
  | "stone"
  | "deep"
  | "basalt"
  | "log"
  | "leaves"
  | "planks"
  | "ore_cyan"
  | "ore_gold"
  | "ore_red"
  | "ore_purple";

export const TEXTURE_KINDS: TextureKind[] = [
  "grass_side",
  "grass_top",
  "dirt",
  "stone",
  "deep",
  "basalt",
  "log",
  "leaves",
  "planks",
  "ore_cyan",
  "ore_gold",
  "ore_red",
  "ore_purple",
];

export const TEX_SIZE = 16;

export type OreColor = "cyan" | "gold" | "red" | "purple";

export const ORE_COLORS: Record<OreColor, [string, string, string]> = {
  cyan: ["#1e7f8c", "#3cc3d4", "#a4f3f9"],
  gold: ["#9c6a12", "#f0b93a", "#ffeaa6"],
  red: ["#8c2a24", "#e0503f", "#ffa392"],
  purple: ["#5b2d8c", "#a66cf0", "#e3caff"],
};

const SHADES = {
  dirt: ["#573821", "#684328", "#774e31", "#875b3a"],
  grass: ["#3b7320", "#478a26", "#55a02e", "#66b83a"],
  stone: ["#595b62", "#676970", "#76787f", "#86888f"],
  deep: ["#2e3039", "#373a44", "#414450", "#4b4f5b"],
  basalt: ["#111115", "#1c1c22", "#29292f", "#393941"],
  bark: ["#3d2919", "#4d3421", "#5e412a", "#6d4e33"],
  leaves: ["#23501a", "#2e6420", "#3a7a28", "#498f32"],
  planks: ["#87613a", "#977043", "#a67c4b", "#b58a56"],
};

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Tileable value noise over the 16×16 texture, 0..1. */
function makeNoise(rand: () => number, cells: number) {
  const grid: number[] = [];
  for (let i = 0; i < cells * cells; i++) grid.push(rand());
  const at = (x: number, y: number) =>
    grid[((y + cells) % cells) * cells + ((x + cells) % cells)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (px: number, py: number) => {
    const fx = (px / TEX_SIZE) * cells;
    const fy = (py / TEX_SIZE) * cells;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = smooth(fx - x0);
    const ty = smooth(fy - y0);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
    return a + (b - a) * ty;
  };
}

const shade = (list: string[], v: number) =>
  list[Math.max(0, Math.min(list.length - 1, Math.floor(v * list.length)))];

function noisy(
  shades: string[],
  seed: number,
  cells = 4,
  jitter = 0.4,
): string[] {
  const rand = mulberry32(seed);
  const n = makeNoise(rand, cells);
  const out: string[] = [];
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      out.push(shade(shades, n(x, y) * (1 - jitter) + rand() * jitter));
    }
  }
  return out;
}

function withOre(seed: number, color: OreColor): string[] {
  const px = noisy(SHADES.stone, 31, 4, 0.45);
  const rand = mulberry32(seed);
  const [dark, mid, light] = ORE_COLORS[color];
  const clusters = 4;
  for (let c = 0; c < clusters; c++) {
    const cx = 2 + Math.floor(rand() * 11);
    const cy = 2 + Math.floor(rand() * 11);
    const shape = [
      [0, 0, light],
      [1, 0, mid],
      [0, 1, mid],
      [1, 1, dark],
      [-1, 1, rand() > 0.5 ? dark : mid],
    ] as const;
    for (const [dx, dy, col] of shape) {
      const x = cx + dx;
      const y = cy + dy;
      if (x >= 0 && x < TEX_SIZE && y >= 0 && y < TEX_SIZE) {
        px[y * TEX_SIZE + x] = col;
      }
    }
  }
  return px;
}

/** Returns 256 hex colours, row-major. */
export function texturePixels(kind: TextureKind): string[] {
  switch (kind) {
    case "dirt": {
      const px = noisy(SHADES.dirt, 11, 4, 0.5);
      const rand = mulberry32(12);
      for (let i = 0; i < 10; i++) px[Math.floor(rand() * 256)] = "#9a6c45";
      return px;
    }
    case "grass_top":
      return noisy(SHADES.grass, 21, 4, 0.55);
    case "grass_side": {
      const px = texturePixels("dirt");
      const top = noisy(SHADES.grass, 22, 4, 0.5);
      const rand = mulberry32(23);
      for (let x = 0; x < TEX_SIZE; x++) {
        const depth = 3 + (rand() < 0.55 ? 1 : 0) + (rand() < 0.25 ? 1 : 0);
        for (let y = 0; y < depth; y++) px[y * TEX_SIZE + x] = top[y * TEX_SIZE + x];
      }
      return px;
    }
    case "stone":
      return noisy(SHADES.stone, 31, 4, 0.45);
    case "deep":
      return noisy(SHADES.deep, 41, 8, 0.35);
    case "basalt":
      return noisy(SHADES.basalt, 51, 4, 0.75);
    case "leaves": {
      const px = noisy(SHADES.leaves, 61, 8, 0.6);
      const rand = mulberry32(62);
      for (let i = 0; i < 34; i++) px[Math.floor(rand() * 256)] = "#173a10";
      return px;
    }
    case "log": {
      const rand = mulberry32(71);
      const n = makeNoise(rand, 4);
      const out: string[] = [];
      for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
          const stripe = x % 4 === 0 ? 0 : x % 4 === 2 ? 0.75 : 0.45;
          out.push(shade(SHADES.bark, stripe * 0.7 + n(x, y) * 0.3));
        }
      }
      return out;
    }
    case "planks": {
      const rand = mulberry32(81);
      const n = makeNoise(rand, 4);
      const out: string[] = [];
      for (let y = 0; y < TEX_SIZE; y++) {
        const board = Math.floor(y / 4);
        const seam = (board * 7 + 3) % TEX_SIZE;
        for (let x = 0; x < TEX_SIZE; x++) {
          if (y % 4 === 3 || x === seam) out.push("#5a3e25");
          else
            out.push(
              shade(SHADES.planks, 0.2 + n(x, board * 4) * 0.55 + rand() * 0.25),
            );
        }
      }
      return out;
    }
    case "ore_cyan":
      return withOre(91, "cyan");
    case "ore_gold":
      return withOre(92, "gold");
    case "ore_red":
      return withOre(93, "red");
    case "ore_purple":
      return withOre(94, "purple");
  }
}

/** Compact SVG (one <rect> per horizontal run of equal colour). */
export function textureSVG(kind: TextureKind): string {
  const px = texturePixels(kind);
  const rects: string[] = [];
  for (let y = 0; y < TEX_SIZE; y++) {
    let x = 0;
    while (x < TEX_SIZE) {
      const col = px[y * TEX_SIZE + x];
      let run = 1;
      while (x + run < TEX_SIZE && px[y * TEX_SIZE + x + run] === col) run++;
      rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${col}"/>`);
      x += run;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges">${rects.join("")}</svg>\n`;
}
