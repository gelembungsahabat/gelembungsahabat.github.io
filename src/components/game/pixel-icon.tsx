// Hand-drawn pixel sprites rendered as crisp inline SVG (always decorative).
import type { ReactElement } from "react";

type Sprite = { rows: string[]; palette: Record<string, string> };

const OUTLINE = "#14111a";

const SPRITES = {
  head: {
    rows: [
      ".PHHHHP.",
      "PHHHHHHP",
      "PHSSSSHP",
      "PSSSSSSP",
      "PSESSESP",
      "PSSSSSSP",
      ".SSMMSS.",
      "..SSSS..",
    ],
    palette: { H: "#2b1d14", S: "#e0b48c", E: "#1b1b1f", M: "#b07d5a", P: "#8b5cf6" },
  },
  bag: {
    rows: [
      "...OOOO...",
      "..O....O..",
      ".OOOOOOOO.",
      "OLLLLLLLLO",
      "OLLLLLLLLO",
      "OLLLGGLLLO",
      "OLLLGYLLLO",
      "OLLLLLLLLO",
      "ODDDDDDDDO",
      ".OOOOOOOO.",
    ],
    palette: { O: OUTLINE, L: "#a8743f", D: "#7a5129", G: "#c98f1c", Y: "#ffe08a" },
  },
  scroll: {
    rows: [
      ".OOOOOOOO.",
      "OWWWWWWWWO",
      ".OPPPPPPO.",
      ".OPKKKKPO.",
      ".OPPPPPPO.",
      ".OPKKKPPO.",
      ".OPPPPPPO.",
      ".OPKKKKPO.",
      "OWWWWWWWWO",
      ".OOOOOOOO.",
    ],
    palette: { O: "#4a3220", W: "#d8c08e", P: "#f3e6c4", K: "#7a6a52" },
  },
  house: {
    rows: [
      "....RR....",
      "...RRRR...",
      "..RRRRRR..",
      ".RRRRRRRR.",
      "RRRRRRRRRR",
      ".WWWWWWWW.",
      ".WGGWWDDW.",
      ".WGGWWDDW.",
      ".WWWWWDDW.",
      ".SSSSSSSS.",
    ],
    palette: { R: "#c0463a", W: "#b58a56", G: "#8fd3f0", D: "#5a3e25", S: "#76787f" },
  },
  book: {
    rows: [
      ".OOOOOOOO.",
      "OCCCCCCCPO",
      "OCYYYYCCPO",
      "OCCCCCCCPO",
      "OCCYYYCCPO",
      "OCCCCCCCPO",
      "OCCCCCCCPO",
      "OCCCCCCCPO",
      "ODDDDDDDPO",
      ".OOOOOOOO.",
    ],
    palette: { O: OUTLINE, C: "#3f6fb5", D: "#2d4f85", Y: "#f7c948", P: "#efe4c8" },
  },
  mail: {
    rows: [
      "OOOOOOOOOO",
      "OWOWWWWOWO",
      "OWWOWWOWWO",
      "OWWWOOWWWO",
      "OWWWWWWWWO",
      "OWWWWWWRWO",
      "OOOOOOOOOO",
    ],
    palette: { O: "#4a3a2a", W: "#f3ead6", R: "#e0503f" },
  },
  star: {
    rows: [
      "....O....",
      "...OYO...",
      "...OYO...",
      "OOOYYYOOO",
      "OYYYYYYYO",
      ".OYYWYYO.",
      "..OYYYO..",
      ".OYYOYYO.",
      ".OOO.OOO.",
    ],
    palette: { O: "#7a4b06", Y: "#f7c948", W: "#fff3c4" },
  },
  gem: {
    rows: [
      "..OOOO..",
      ".OLLCCO.",
      "OLLCCCCO",
      "OCCCCCDO",
      ".OCCCDO.",
      "..OCDO..",
      "...OO...",
    ],
    palette: { O: OUTLINE, L: "#a4f3f9", C: "#3cc3d4", D: "#1e7f8c" },
  },
  ingot: {
    rows: [
      "...OOOOOOO",
      "..OLLLLLCO",
      ".OLCCCCCDO",
      "OCCCCCCDDO",
      "OOOOOOOOOO",
    ],
    palette: { O: OUTLINE, L: "#ffeaa6", C: "#f0b93a", D: "#9c6a12" },
  },
  hammer: {
    rows: [
      ".OOOOOO.",
      "OLLLLCCO",
      "OCCCCCDO",
      ".OOWWOO.",
      "...WW...",
      "...WW...",
      "...WW...",
      "...OO...",
    ],
    palette: { O: OUTLINE, L: "#ffa392", C: "#e0503f", D: "#8c2a24", W: "#8a6339" },
  },
  crystal: {
    rows: [
      "...OO...",
      "..OLCO..",
      ".OLCCCO.",
      ".OLCCDO.",
      "OLCCCDDO",
      "OCCCCDDO",
      ".OCCDDO.",
      "..OOOO..",
    ],
    palette: { O: OUTLINE, L: "#e3caff", C: "#a66cf0", D: "#5b2d8c" },
  },
} satisfies Record<string, Sprite>;

export type PixelIconName = keyof typeof SPRITES;

type Props = {
  name: PixelIconName;
  size?: number;
  className?: string;
};

export function PixelIcon({ name, size = 24, className }: Props) {
  const { rows, palette } = SPRITES[name] as Sprite;
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const rects: ReactElement[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) run++;
      if (ch !== "." && palette[ch]) {
        rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={run} height={1} fill={palette[ch]} />);
      }
      x += run;
    }
  });
  const scale = size / Math.max(w, h);
  return (
    <svg
      className={className ? `pixel-icon ${className}` : "pixel-icon"}
      viewBox={`0 0 ${w} ${h}`}
      width={Math.round(w * scale)}
      height={Math.round(h * scale)}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {rects}
    </svg>
  );
}
