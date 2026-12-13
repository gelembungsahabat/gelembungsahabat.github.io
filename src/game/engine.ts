// A small 2D side-view block world: procedural terrain, a walking player,
// mining with crack progress, block placing, particles and parallax sky.
// All coordinates are in blocks unless suffixed with "Px" (device pixels).

import {
  ORE_COLORS,
  TEX_SIZE,
  mulberry32,
  texturePixels,
  type OreColor,
  type TextureKind,
} from "./textures";
import { play } from "./sfx";
import { unlock } from "./achievements";

export const B = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  DEEP: 4,
  BASALT: 5,
  LOG: 6,
  LEAVES: 7,
  PLANKS: 8,
  ORE_CYAN: 9,
  ORE_GOLD: 10,
  ORE_RED: 11,
  ORE_PURPLE: 12,
} as const;

type BlockInfo = { name: string; hard: number; tex: TextureKind; ore?: OreColor };

export const BLOCKS: Record<number, BlockInfo> = {
  [B.GRASS]: { name: "Grass", hard: 0.35, tex: "grass_side" },
  [B.DIRT]: { name: "Dirt", hard: 0.3, tex: "dirt" },
  [B.STONE]: { name: "Stone", hard: 0.75, tex: "stone" },
  [B.DEEP]: { name: "Deep Stone", hard: 1.0, tex: "deep" },
  [B.BASALT]: { name: "Basalt", hard: Infinity, tex: "basalt" },
  [B.LOG]: { name: "Log", hard: 0.55, tex: "log" },
  [B.LEAVES]: { name: "Leaves", hard: 0.12, tex: "leaves" },
  [B.PLANKS]: { name: "Planks", hard: 0.45, tex: "planks" },
  [B.ORE_CYAN]: { name: "Frontend Ore", hard: 0.9, tex: "ore_cyan", ore: "cyan" },
  [B.ORE_GOLD]: { name: "Backend Ore", hard: 0.9, tex: "ore_gold", ore: "gold" },
  [B.ORE_RED]: { name: "Tooling Ore", hard: 0.9, tex: "ore_red", ore: "red" },
  [B.ORE_PURPLE]: { name: "Concept Ore", hard: 0.9, tex: "ore_purple", ore: "purple" },
};

const ORE_BLOCKS = [B.ORE_CYAN, B.ORE_GOLD, B.ORE_RED, B.ORE_PURPLE];

export type SkillVeins = { color: OreColor; skills: string[] }[];

export type WorldStats = {
  mined: number;
  oresFound: number;
  oresTotal: number;
  selected: { type: number; name: string; tex: TextureKind; count: number } | null;
  mode: "mine" | "build";
};

type Options = {
  skills: SkillVeins;
  reducedMotion: boolean;
  onStats: (s: WorldStats) => void;
  onPlay: () => void;
  /** Called when the idle (not yet playing) world is clicked or tapped. */
  onRequestPlay: (pointerType: string) => void;
};

type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number };
type FloatText = { x: number; y: number; text: string; color: string; life: number };
type Cloud = { x: number; y: number; w: number; h: number };

const W = 200;
const H = 48;
const GROUND_ROWS = 9; // surface sits ~9 rows above the world bottom
const REACH = 5.25;
const GRAVITY = 32;
const JUMP_V = 10.2;
const WALK = 5.2;

export class VoxelGame {
  private ctx: CanvasRenderingContext2D;
  private tiles = new Uint8Array(W * H);
  private surface = new Int16Array(W); // original surface row per column
  private oreSkill = new Map<number, string>();
  private tex = new Map<TextureKind, HTMLCanvasElement>();
  private texPixels = new Map<TextureKind, string[]>();
  private mountainsFar: number[] = [];
  private mountainsNear: number[] = [];
  private clouds: Cloud[] = [];
  private particles: Particle[] = [];
  private texts: FloatText[] = [];

  private bs = 28; // block size in device px
  private viewW = 0; // in blocks
  private viewH = 0;
  private camX = 0;
  private camY = 0;
  private camReady = false;

  private p = { x: 0, y: 0, w: 0.6, h: 1.75, vx: 0, vy: 0, onGround: false, facing: 1, walk: 0, walked: 0 };

  private keys = new Set<string>();
  private touchKeys = new Set<string>();
  private pointer = { x: 0, y: 0, inside: false, down: false, button: 0 };
  private mining: { idx: number; progress: number; hitTimer: number } | null = null;

  private inventory = new Map<number, number>();
  private selected = 0;
  private mode: "mine" | "build" = "mine";
  private mined = 0;
  private foundSkills = new Set<string>();
  private foundColors = new Set<OreColor>();
  private oresTotal: number;

  private raf = 0;
  private last = 0;
  private time = 0;
  private active = true;
  private played = false;
  private enabled = false;
  private disposers: (() => void)[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    private opts: Options,
  ) {
    this.ctx = ctx;
    this.oresTotal = opts.skills.reduce((n, v) => n + v.skills.length, 0);
    this.buildTextures();
    this.generate(20251213);
    this.bindInput();
    this.emitStats();
  }

  // ─── Setup ──────────────────────────────────────────────────────────
  private buildTextures() {
    for (const info of Object.values(BLOCKS)) {
      if (this.tex.has(info.tex)) continue;
      const px = texturePixels(info.tex);
      this.texPixels.set(info.tex, px);
      const c = document.createElement("canvas");
      c.width = c.height = TEX_SIZE;
      const cx = c.getContext("2d");
      if (!cx) continue;
      px.forEach((col, i) => {
        cx.fillStyle = col;
        cx.fillRect(i % TEX_SIZE, Math.floor(i / TEX_SIZE), 1, 1);
      });
      this.tex.set(info.tex, c);
    }
  }

  private generate(seed: number) {
    const r = mulberry32(seed);
    const spawn = Math.floor(W / 2);
    const [p1, p2, p3] = [r() * 100, r() * 100, r() * 100];

    for (let x = 0; x < W; x++) {
      const d = Math.min(1, Math.abs(x - spawn) / 14);
      const flat = d * d * (3 - 2 * d);
      const h = (2.4 * Math.sin(x / 13 + p1) + 1.5 * Math.sin(x / 6.1 + p2) + 0.8 * Math.sin(x / 3.3 + p3)) * flat;
      const s = H - GROUND_ROWS - Math.max(-2, Math.min(3, Math.round(h)));
      this.surface[x] = s;
      const dirtDepth = 3 + Math.floor(r() * 2);
      for (let y = s; y < H; y++) {
        let t: number = B.STONE;
        if (y === s) t = B.GRASS;
        else if (y < s + dirtDepth) t = B.DIRT;
        else if (y >= H - 4) t = B.DEEP;
        if (y === H - 1 || (y === H - 2 && r() < 0.5)) t = B.BASALT;
        this.set(x, y, t);
      }
    }

    // Caves: a few random-walk worms below the dirt line.
    for (let c = 0; c < 7; c++) {
      let cx = 4 + r() * (W - 8);
      let cy = H - 6 + r() * 2;
      let ang = r() * Math.PI * 2;
      const len = 14 + r() * 22;
      for (let i = 0; i < len; i++) {
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 0; dy++) {
            const tx = Math.round(cx + dx);
            const ty = Math.round(cy + dy);
            if (this.inWorld(tx, ty) && ty < H - 2 && ty > this.surface[tx] + 3 && Math.abs(tx - spawn) > 3) {
              this.set(tx, ty, B.AIR);
            }
          }
        ang += (r() - 0.5) * 0.9;
        cx += Math.cos(ang);
        cy = Math.max(this.surface[Math.round(Math.max(0, Math.min(W - 1, cx)))] + 4, Math.min(H - 3, cy + Math.sin(ang) * 0.5));
      }
    }

    // Skill ores: each vein is tagged with a real skill name.
    const veins = this.opts.skills;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const t = this.get(x, y);
        if ((t === B.STONE || t === B.DEEP) && r() < 0.045) {
          const vi = Math.floor(r() * veins.length);
          const vein = veins[vi];
          const skill = vein.skills[Math.floor(r() * vein.skills.length)];
          const block = ORE_BLOCKS[["cyan", "gold", "red", "purple"].indexOf(vein.color)];
          const size = 1 + Math.floor(r() * 3);
          for (let k = 0; k < size; k++) {
            const ox = x + (k === 1 ? 1 : 0);
            const oy = y + (k === 2 ? 1 : 0);
            const ot = this.get(ox, oy);
            if (ot === B.STONE || ot === B.DEEP) {
              this.set(ox, oy, block);
              this.oreSkill.set(oy * W + ox, skill);
            }
          }
        }
      }

    // Trees.
    let lastTree = -10;
    for (let x = 3; x < W - 3; x++) {
      if (Math.abs(x - spawn) < 5 || x - lastTree < 5 || r() > 0.16) continue;
      lastTree = x;
      const s = this.surface[x];
      const trunk = 3 + Math.floor(r() * 3);
      for (let i = 1; i <= trunk; i++) this.set(x, s - i, B.LOG);
      const top = s - trunk;
      for (let dy = -2; dy <= 1; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const corner = Math.abs(dx) === 2 && (dy === -2 || dy === 1);
          if (corner && r() < 0.8) continue;
          if (dy === -2 && Math.abs(dx) > 1) continue;
          if (this.get(x + dx, top + dy) === B.AIR) this.set(x + dx, top + dy, B.LEAVES);
        }
    }

    // A tiny planks hut near spawn: something to break and rebuild.
    const hutX = spawn + 9;
    const hs = this.surface[hutX];
    for (let dx = 0; dx < 5; dx++) {
      for (let dy = 1; dy <= 3; dy++) {
        const wall = dx === 0 || dx === 4;
        if (wall && !(dx === 0 && dy <= 2)) this.set(hutX + dx, hs - dy, B.PLANKS);
        else if (!wall) this.set(hutX + dx, hs - dy, B.AIR);
      }
      this.set(hutX + dx, hs - 4, B.PLANKS);
      this.set(hutX + dx, hs, B.PLANKS);
    }
    for (let dx = 1; dx < 4; dx++) this.set(hutX + dx, hs - 5, B.PLANKS);

    // Parallax silhouettes and clouds.
    const mr = mulberry32(seed + 7);
    const ridge = (len: number, amp: number, base: number) => {
      const out: number[] = [];
      let v = base;
      for (let i = 0; i < len; i++) {
        v += Math.round((mr() - 0.5) * 2);
        v = Math.max(base - amp, Math.min(base + amp, v));
        out.push(v);
      }
      return out;
    };
    this.mountainsFar = ridge(260, 4, 13);
    this.mountainsNear = ridge(260, 3, 9);
    for (let i = 0; i < 16; i++) {
      this.clouds.push({ x: mr() * 160, y: 2 + mr() * 12, w: 3 + Math.floor(mr() * 6), h: 1 + (mr() < 0.4 ? 1 : 0) });
    }

    this.p.x = spawn + 0.2;
    this.p.y = this.surface[spawn] - this.p.h - 0.01;
  }

  // ─── Tile helpers ───────────────────────────────────────────────────
  private inWorld(x: number, y: number) {
    return x >= 0 && x < W && y >= 0 && y < H;
  }
  private get(x: number, y: number): number {
    if (x < 0 || x >= W || y >= H) return B.BASALT;
    if (y < 0) return B.AIR;
    return this.tiles[y * W + x];
  }
  private set(x: number, y: number, t: number) {
    if (this.inWorld(x, y)) this.tiles[y * W + x] = t;
  }
  private solid(x: number, y: number) {
    return this.get(x, y) !== B.AIR;
  }
  private collides(x: number, y: number, w: number, h: number) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + w - 1e-6);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + h - 1e-6);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (this.solid(tx, ty)) return true;
    return false;
  }

  // ─── Input ──────────────────────────────────────────────────────────
  private bindInput() {
    const c = this.canvas;
    const on = <K extends keyof HTMLElementEventMap>(
      el: HTMLElement,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
      opts?: AddEventListenerOptions,
    ) => {
      el.addEventListener(type, fn, opts);
      this.disposers.push(() => el.removeEventListener(type, fn, opts));
    };

    const toCanvas = (e: PointerEvent) => {
      const rect = c.getBoundingClientRect();
      const dpr = c.width / Math.max(1, rect.width);
      this.pointer.x = (e.clientX - rect.left) * dpr;
      this.pointer.y = (e.clientY - rect.top) * dpr;
    };

    on(c, "pointerdown", (e) => {
      toCanvas(e);
      if (!this.enabled) {
        // First click only starts play mode; it never mines by accident.
        this.opts.onRequestPlay(e.pointerType);
        return;
      }
      this.pointer.inside = true;
      this.pointer.down = true;
      this.pointer.button = e.button;
      this.markPlayed();
      if (e.button === 2 || this.mode === "build") this.tryPlace();
    });
    on(c, "pointermove", (e) => {
      toCanvas(e);
      this.pointer.inside = true;
    });
    const release = () => {
      this.pointer.down = false;
      this.mining = null;
    };
    on(c, "pointerup", release);
    on(c, "pointercancel", release);
    on(c, "pointerleave", () => {
      release();
      this.pointer.inside = false;
    });
    on(c, "contextmenu", (e) => e.preventDefault());

    on(c, "keydown", (e) => {
      if (!this.enabled) return;
      const k = this.keyName(e.code);
      if (k) {
        e.preventDefault();
        this.keys.add(k);
        this.markPlayed();
      } else if (e.code === "KeyQ" || e.code === "KeyE") {
        this.cycleSelected(e.code === "KeyE" ? 1 : -1);
      } else if (e.code === "KeyB") {
        this.toggleMode();
      } else if (e.code === "Escape") {
        c.blur();
      }
    });
    on(c, "keyup", (e) => {
      const k = this.keyName(e.code);
      if (k) this.keys.delete(k);
    });
    on(c, "blur", () => this.keys.clear());

    const vis = () => this.setActive(this.active);
    document.addEventListener("visibilitychange", vis);
    this.disposers.push(() => document.removeEventListener("visibilitychange", vis));
  }

  private keyName(code: string): string | null {
    switch (code) {
      case "KeyA":
      case "ArrowLeft":
        return "left";
      case "KeyD":
      case "ArrowRight":
        return "right";
      case "KeyW":
      case "ArrowUp":
      case "Space":
        return "jump";
      default:
        return null;
    }
  }

  private markPlayed() {
    if (!this.played) {
      this.played = true;
      this.opts.onPlay();
    }
  }

  /** On-screen controls for touch devices. */
  setTouchKey(key: "left" | "right" | "jump", down: boolean) {
    if (down) {
      this.touchKeys.add(key);
      this.markPlayed();
    } else this.touchKeys.delete(key);
  }

  toggleMode() {
    this.mode = this.mode === "mine" ? "build" : "mine";
    play("click");
    this.emitStats();
  }

  cycleSelected(dir: number) {
    const owned = this.ownedTypes();
    if (owned.length === 0) return;
    const i = owned.indexOf(this.selected);
    this.selected = owned[(i + dir + owned.length) % owned.length];
    play("click");
    this.emitStats();
  }

  private ownedTypes(): number[] {
    return [...this.inventory.entries()].filter(([, n]) => n > 0).map(([t]) => t).sort((a, b) => a - b);
  }

  // ─── Lifecycle ──────────────────────────────────────────────────────
  resize(cssW: number, cssH: number, playzoneCss: number, dpr: number) {
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    const cssBs = Math.max(18, Math.min(34, Math.round(playzoneCss / 13)));
    this.bs = Math.max(8, Math.round(cssBs * dpr));
    this.viewW = w / this.bs;
    this.viewH = h / this.bs;
    this.camReady = false;
    if (!this.raf) this.draw();
  }

  /** Play mode on/off. While off, the world is scenery and ignores input. */
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.touchKeys.clear();
      this.pointer.down = false;
      this.mining = null;
    }
  }

  setActive(active: boolean) {
    this.active = active;
    const run = active && document.visibilityState !== "hidden";
    if (run && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    } else if (!run && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.disposers.forEach((d) => d());
  }

  private frame = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    this.update(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  // ─── Simulation ─────────────────────────────────────────────────────
  private update(dt: number) {
    const p = this.p;
    const held = (k: string) => this.keys.has(k) || this.touchKeys.has(k);
    const dir = (held("right") ? 1 : 0) - (held("left") ? 1 : 0);
    if (dir) p.facing = dir;
    p.vx += (dir * WALK - p.vx) * Math.min(1, dt * 14);
    if (held("jump") && p.onGround) {
      p.vy = -JUMP_V;
      p.onGround = false;
    }
    p.vy = Math.min(p.vy + GRAVITY * dt, 22);

    // Horizontal, with auto-step up single blocks.
    const dx = p.vx * dt;
    if (!this.collides(p.x + dx, p.y, p.w, p.h)) p.x += dx;
    else {
      if (p.onGround && dir && !this.collides(p.x + dir * 0.15, p.y - 1.05, p.w, p.h)) {
        p.vy = -8.6;
        p.onGround = false;
      }
      p.x = dx > 0 ? Math.floor(p.x + p.w + dx) - p.w - 1e-3 : Math.floor(p.x + dx) + 1 + 1e-3;
      p.vx = 0;
    }

    const dy = p.vy * dt;
    if (!this.collides(p.x, p.y + dy, p.w, p.h)) {
      p.y += dy;
      p.onGround = false;
    } else {
      if (dy > 0) {
        p.y = Math.floor(p.y + p.h + dy) - p.h - 1e-3;
        p.onGround = true;
      } else p.y = Math.floor(p.y + dy) + 1 + 1e-3;
      p.vy = 0;
    }

    if (Math.abs(p.vx) > 0.5 && p.onGround) {
      p.walk += dt * Math.abs(p.vx) * 2.2;
      p.walked += Math.abs(dx);
      if (p.walked > 4) unlock("touch-grass");
    } else p.walk = 0;

    // Mining.
    const target = this.hoverTile();
    if (this.pointer.down && this.pointer.button === 0 && this.mode === "mine" && target && target.reach) {
      const t = this.get(target.x, target.y);
      const info = BLOCKS[t];
      const idx = target.y * W + target.x;
      if (info && Number.isFinite(info.hard)) {
        if (!this.mining || this.mining.idx !== idx) this.mining = { idx, progress: 0, hitTimer: 0 };
        this.mining.progress += dt / info.hard;
        this.mining.hitTimer -= dt;
        if (this.mining.hitTimer <= 0) {
          play("hit");
          this.mining.hitTimer = 0.22;
          this.spawnParticles(target.x, target.y, info.tex, 2, 0.6);
        }
        if (this.mining.progress >= 1) {
          this.breakBlock(target.x, target.y);
          this.mining = null;
        }
      } else this.mining = null;
    } else if (this.mining && (!target || this.mining.idx !== target.y * W + target.x)) {
      this.mining = null;
    }

    // Particles & floating text.
    for (const pt of this.particles) {
      pt.vy += GRAVITY * 0.6 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (this.solid(Math.floor(pt.x), Math.floor(pt.y))) {
        pt.vy *= -0.3;
        pt.vx *= 0.6;
        pt.y -= 0.05;
      }
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const t of this.texts) {
      t.y -= dt * 1.1;
      t.life -= dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);

    if (!this.opts.reducedMotion) for (const c of this.clouds) c.x = (c.x + dt * 0.35) % 160;

    // Camera.
    const tx = Math.max(0, Math.min(W - this.viewW, p.x + p.w / 2 - this.viewW / 2));
    const ty = Math.min(H - this.viewH, p.y - this.viewH * 0.35);
    if (!this.camReady) {
      this.camX = tx;
      this.camY = ty;
      this.camReady = true;
    } else {
      const k = Math.min(1, dt * 6);
      this.camX += (tx - this.camX) * k;
      this.camY += (ty - this.camY) * k;
    }
  }

  private hoverTile(): { x: number; y: number; reach: boolean } | null {
    if (!this.enabled || !this.pointer.inside) return null;
    const x = Math.floor(this.camX + this.pointer.x / this.bs);
    const y = Math.floor(this.camY + this.pointer.y / this.bs);
    if (!this.inWorld(x, y)) return null;
    const px = this.p.x + this.p.w / 2;
    const py = this.p.y + this.p.h * 0.35;
    const reach = Math.hypot(x + 0.5 - px, y + 0.5 - py) <= REACH;
    return { x, y, reach };
  }

  private breakBlock(x: number, y: number) {
    const t = this.get(x, y);
    const info = BLOCKS[t];
    if (!info) return;
    this.set(x, y, B.AIR);
    this.mined++;
    this.spawnParticles(x, y, info.tex, 14, 1);
    play("break");
    unlock("first-block");

    if (info.ore) {
      const skill = this.oreSkill.get(y * W + x) ?? info.name;
      this.oreSkill.delete(y * W + x);
      this.foundSkills.add(skill);
      this.foundColors.add(info.ore);
      this.texts.push({ x: x + 0.5, y: y + 0.2, text: `+${skill}`, color: ORE_COLORS[info.ore][2], life: 1.6 });
      play("ore");
      unlock("first-ore");
      if (this.foundColors.size >= 4) unlock("full-stack");
    } else {
      const drop = t === B.GRASS ? B.DIRT : t;
      this.inventory.set(drop, (this.inventory.get(drop) ?? 0) + 1);
      if (!this.inventory.get(this.selected)) this.selected = drop;
    }
    this.emitStats();
  }

  private tryPlace() {
    const target = this.hoverTile();
    if (!target || !target.reach) return;
    const { x, y } = target;
    if (this.get(x, y) !== B.AIR) return;
    const count = this.inventory.get(this.selected) ?? 0;
    if (count <= 0) return;
    const p = this.p;
    if (x + 1 > p.x && x < p.x + p.w && y + 1 > p.y && y < p.y + p.h) return;
    const neighbour = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([dx, dy]) => this.solid(x + dx, y + dy) && this.inWorld(x + dx, y + dy));
    if (!neighbour) return;
    this.set(x, y, this.selected);
    this.inventory.set(this.selected, count - 1);
    if (count - 1 <= 0) this.selected = this.ownedTypes()[0] ?? 0;
    play("place");
    unlock("architect");
    this.emitStats();
  }

  private spawnParticles(x: number, y: number, tex: TextureKind, n: number, speed: number) {
    const px = this.texPixels.get(tex) ?? ["#888"];
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + 0.2 + Math.random() * 0.6,
        y: y + 0.2 + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * 6 * speed,
        vy: (-Math.random() * 6 - 1) * speed,
        life: 0.5 + Math.random() * 0.5,
        color: px[Math.floor(Math.random() * px.length)],
        size: 0.12 + Math.random() * 0.1,
      });
    }
  }

  private emitStats() {
    const count = this.inventory.get(this.selected) ?? 0;
    const info = BLOCKS[this.selected];
    this.opts.onStats({
      mined: this.mined,
      oresFound: this.foundSkills.size,
      oresTotal: this.oresTotal,
      selected: count > 0 && info ? { type: this.selected, name: info.name, tex: info.tex, count } : null,
      mode: this.mode,
    });
  }

  // ─── Rendering ──────────────────────────────────────────────────────
  private draw() {
    const { ctx, bs } = this;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    if (!this.camReady) this.update(0);
    ctx.imageSmoothingEnabled = false;

    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, ch);
    sky.addColorStop(0, "#4f97dc");
    sky.addColorStop(0.65, "#93cdf2");
    sky.addColorStop(1, "#c9ecfb");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cw, ch);

    // Sun (screen-space, blocky halo).
    const sunS = Math.round(bs * 2.2);
    const sunX = Math.round(cw * 0.8);
    const sunY = Math.round(ch * 0.1);
    ctx.fillStyle = "rgba(255, 246, 200, 0.25)";
    ctx.fillRect(sunX - sunS * 0.5, sunY - sunS * 0.5, sunS * 2, sunS * 2);
    ctx.fillStyle = "#fff6c8";
    ctx.fillRect(sunX, sunY, sunS, sunS);
    ctx.fillStyle = "#ffe48a";
    ctx.fillRect(sunX + sunS * 0.15, sunY + sunS * 0.15, sunS * 0.7, sunS * 0.7);

    const ox = Math.round(this.camX * bs);
    const oy = Math.round(this.camY * bs);
    const groundY = (H - GROUND_ROWS) * bs - oy; // baseline for parallax layers

    // Clouds.
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    for (const c of this.clouds) {
      const cx = Math.round(((c.x * bs - ox * 0.15) % (160 * bs) + 160 * bs) % (160 * bs)) - 20 * bs;
      const cy = Math.round(c.y * bs - oy * 0.1 - (H - GROUND_ROWS - 30) * bs * 0.1);
      ctx.fillRect(cx, cy, c.w * bs, c.h * bs * 0.6);
      ctx.fillStyle = "rgba(225,236,245,0.92)";
      ctx.fillRect(cx, cy + c.h * bs * 0.6, c.w * bs, bs * 0.2);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
    }

    // Parallax ridges.
    const ridge = (cols: number[], factor: number, color: string, lift: number) => {
      ctx.fillStyle = color;
      const start = Math.floor((ox * factor) / bs);
      const shift = Math.round((ox * factor) % bs);
      for (let i = 0; i <= this.viewW + 2; i++) {
        const v = cols[(((start + i) % cols.length) + cols.length) % cols.length];
        const top = Math.round(groundY - (v + lift) * bs * 0.5);
        ctx.fillRect(i * bs - shift, top, bs, ch - top);
      }
    };
    ridge(this.mountainsFar, 0.2, "#a9cbe4", 6);
    ridge(this.mountainsNear, 0.45, "#7fa9a0", 2);

    // Tiles.
    const x0 = Math.max(0, Math.floor(this.camX));
    const x1 = Math.min(W - 1, Math.ceil(this.camX + this.viewW));
    const y0 = Math.max(0, Math.floor(this.camY));
    const y1 = Math.min(H - 1, Math.ceil(this.camY + this.viewH));
    const deep = this.tex.get("deep");
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const t = this.tiles[y * W + x];
        const sx = x * bs - ox;
        const sy = y * bs - oy;
        const below = y - this.surface[x];
        if (t === B.AIR) {
          // Back wall for dug-out / cave space underground.
          if (below > 0 && deep) {
            ctx.drawImage(deep, sx, sy, bs, bs);
            ctx.fillStyle = "rgba(0,0,0,0.55)";
            ctx.fillRect(sx, sy, bs, bs);
          }
          continue;
        }
        const info = BLOCKS[t];
        const img = info && this.tex.get(info.tex);
        if (img) ctx.drawImage(img, sx, sy, bs, bs);
        if (below > 1) {
          ctx.fillStyle = `rgba(0,0,0,${Math.min(0.45, (below - 1) * 0.045)})`;
          ctx.fillRect(sx, sy, bs, bs);
        }
      }
    }

    // Hover outline + crack overlay.
    const hover = this.hoverTile();
    if (hover && (this.get(hover.x, hover.y) !== B.AIR || this.mode === "build")) {
      const sx = hover.x * bs - ox;
      const sy = hover.y * bs - oy;
      const lw = Math.max(2, Math.round(bs / 14));
      ctx.lineWidth = lw;
      ctx.strokeStyle = hover.reach ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.3)";
      ctx.strokeRect(sx + lw / 2, sy + lw / 2, bs - lw, bs - lw);
      if (this.mining && this.mining.idx === hover.y * W + hover.x) this.drawCrack(sx, sy, this.mining.progress, this.mining.idx);
    }

    this.drawPlayer(ox, oy);

    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      const s = Math.max(2, Math.round(pt.size * bs));
      ctx.fillRect(Math.round(pt.x * bs - ox - s / 2), Math.round(pt.y * bs - oy - s / 2), s, s);
    }

    if (this.texts.length) {
      ctx.font = `700 ${Math.round(bs * 0.55)}px "Pixel UI", ui-monospace, monospace`;
      ctx.textAlign = "center";
      for (const t of this.texts) {
        const a = Math.min(1, t.life * 1.5);
        const tx = Math.round(t.x * bs - ox);
        const ty = Math.round(t.y * bs - oy);
        ctx.fillStyle = `rgba(0,0,0,${a * 0.8})`;
        ctx.fillText(t.text, tx + 2, ty + 2);
        ctx.globalAlpha = a;
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, tx, ty);
        ctx.globalAlpha = 1;
      }
    }
  }

  private drawCrack(sx: number, sy: number, progress: number, seed: number) {
    const { ctx, bs } = this;
    const stage = Math.min(5, Math.floor(progress * 6));
    ctx.fillStyle = `rgba(0,0,0,${0.06 * stage})`;
    ctx.fillRect(sx, sy, bs, bs);
    const r = mulberry32(seed);
    const u = bs / 16;
    ctx.fillStyle = "rgba(20,14,10,0.85)";
    for (let i = 0; i < stage * 3; i++) {
      let cx = 8;
      let cy = 8;
      const ang = r() * Math.PI * 2;
      for (let s = 0; s < 3 + stage; s++) {
        cx += Math.round(Math.cos(ang) + (r() - 0.5));
        cy += Math.round(Math.sin(ang) + (r() - 0.5));
        if (cx < 0 || cx > 15 || cy < 0 || cy > 15) break;
        ctx.fillRect(Math.round(sx + cx * u), Math.round(sy + cy * u), Math.ceil(u), Math.ceil(u));
      }
    }
  }

  private drawPlayer(ox: number, oy: number) {
    const { ctx, bs, p } = this;
    const u = (p.w * bs) / 6; // sprite is 6 units wide, 17.5 tall
    const px = Math.round(p.x * bs - ox);
    const py = Math.round(p.y * bs - oy);
    const R = (x: number, y: number, w: number, h: number, c: string) => {
      ctx.fillStyle = c;
      const fx = p.facing > 0 ? x : 6 - x - w;
      ctx.fillRect(Math.round(px + fx * u), Math.round(py + y * u), Math.ceil(w * u), Math.ceil(h * u));
    };
    const swing = p.walk ? Math.round(Math.sin(p.walk * 3) * 1.2) : 0;
    const blink = Math.floor(this.time * 10) % 42 === 0;

    // Legs & shoes.
    R(1, 12 + Math.max(0, swing), 2, 5 - Math.max(0, swing), "#2f3e66");
    R(3, 12 + Math.max(0, -swing), 2, 5 - Math.max(0, -swing), "#3a4b7a");
    R(1, 16.5, 2, 1, "#1d1d22");
    R(3, 16.5, 2, 1, "#1d1d22");
    // Hoodie body + arms.
    R(0.5, 6, 5, 6.5, "#6d4bd8");
    R(2.5, 6, 1, 6.5, "#8b6cf0");
    R(-0.3, 6.5 + swing * 0.5, 1, 5, "#5a3bc0");
    R(5.3, 6.5 - swing * 0.5, 1, 5, "#5a3bc0");
    R(-0.3, 11.5 + swing * 0.5, 1, 1, "#e0b48c");
    R(5.3, 11.5 - swing * 0.5, 1, 1, "#e0b48c");
    // Head.
    R(0, 0, 6, 6, "#e0b48c");
    R(0, 0, 6, 1.6, "#2b1d14");
    R(0, 1.6, 1, 1.4, "#2b1d14");
    if (!blink) {
      R(3, 3, 1, 1, "#1b1b1f");
      R(5, 3, 1, 1, "#1b1b1f");
    }
    R(3.5, 4.6, 1.5, 0.5, "#b07d5a");
    // Headphones (the signature purple).
    R(-0.4, 2, 1.2, 2.2, "#8b5cf6");
    R(-0.2, -0.5, 6.4, 0.6, "#3b2a6e");
  }
}
