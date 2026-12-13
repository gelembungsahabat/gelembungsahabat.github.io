// Regenerates public/textures/*.svg from src/game/textures.ts.
// Run with: pnpm textures
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { TEXTURE_KINDS, textureSVG } from "../src/game/textures.ts";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "textures");
mkdirSync(outDir, { recursive: true });

for (const kind of TEXTURE_KINDS) {
  writeFileSync(join(outDir, `${kind}.svg`), textureSVG(kind));
}
console.log(`wrote ${TEXTURE_KINDS.length} textures to ${outDir}`);
