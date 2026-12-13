import { useEffect, useRef, useState } from "react";
import type {
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
} from "react";
import { VoxelGame, type WorldStats } from "../../game/engine";
import { isMuted, onMuteChange, setMuted, unlockAudio } from "../../game/sfx";
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_IDS,
  getUnlocked,
  onUnlock,
  unlock,
  type AchievementId,
} from "../../game/achievements";
import { skillVeins } from "./skill-meta";
import { PixelIcon } from "./pixel-icon";
import { AchievementToasts } from "./achievement-toasts";

const INITIAL: WorldStats = {
  mined: 0,
  oresFound: 0,
  oresTotal: 0,
  selected: null,
  mode: "mine",
};

/** Keep keyboard focus on the canvas when a HUD button is clicked with the mouse. */
const keepFocus = { onMouseDown: (e: MouseEvent) => e.preventDefault() };

/**
 * The title-screen world. It has two clearly separate states:
 *  - idle: the world is scenery behind the profile card, with one "Play" button;
 *  - playing: the card fades back, and the game HUD, controls and
 *    achievements appear. Esc, the Exit button or clicking away leaves.
 * Nothing game-related is shown outside this header.
 */
export function VoxelWorld() {
  const worldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<VoxelGame | null>(null);
  const [stats, setStats] = useState<WorldStats>(INITIAL);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [unlocked, setUnlocked] = useState<Set<AchievementId>>(new Set());
  const [logOpen, setLogOpen] = useState(false);

  const start = () => {
    setPlaying(true);
    unlock("spawn");
    canvasRef.current?.focus({ preventScroll: true });
    // On small screens the card fills the viewport: bring the terrain into view.
    const zone = zoneRef.current;
    if (zone && zone.getBoundingClientRect().bottom > window.innerHeight + 4) {
      const reduce = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      zone.scrollIntoView({
        block: "end",
        behavior: reduce ? "auto" : "smooth",
      });
    }
  };

  const exit = () => {
    setPlaying(false);
    setLogOpen(false);
    const active = document.activeElement as HTMLElement | null;
    if (active && worldRef.current?.contains(active)) active.blur();
  };

  useEffect(() => {
    setMutedState(isMuted());
    setUnlocked(getUnlocked());
    const offMute = onMuteChange(setMutedState);
    const offUnlock = onUnlock(() => setUnlocked(getUnlocked()));
    const gesture = () => unlockAudio();
    window.addEventListener("pointerdown", gesture);
    window.addEventListener("keydown", gesture);
    const cleanupBase = () => {
      offMute();
      offUnlock();
      window.removeEventListener("pointerdown", gesture);
      window.removeEventListener("keydown", gesture);
    };

    const canvas = canvasRef.current;
    const zone = zoneRef.current;
    const host = canvas?.closest<HTMLElement>(".hero");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !zone || !host || !ctx) return cleanupBase;

    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const game = new VoxelGame(canvas, ctx, {
      skills: skillVeins,
      reducedMotion,
      onStats: setStats,
      onPlay: () => {},
      // A mouse click on the idle world starts the game. Touches don't, so
      // scrolling past the world on a phone never starts it by accident.
      onRequestPlay: (pointerType) => {
        if (pointerType === "mouse") start();
      },
    });
    gameRef.current = game;

    const resize = () =>
      game.resize(
        host.clientWidth,
        host.clientHeight,
        zone.clientHeight,
        window.devicePixelRatio || 1,
      );
    resize();
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(host);
    ro?.observe(zone);

    // Only animate while on screen; scrolling away ends play mode.
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(([entry]) => {
        game.setActive(entry.isIntersecting);
        if (!entry.isIntersecting) exit();
      });
      io.observe(canvas);
    } else game.setActive(true);
    setReady(true);

    return () => {
      cleanupBase();
      ro?.disconnect();
      io?.disconnect();
      game.destroy();
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    gameRef.current?.setEnabled(playing);
    canvasRef.current
      ?.closest(".hero")
      ?.classList.toggle("is-playing", playing);
  }, [playing]);

  // Focus leaving the world (clicking the page, tabbing out) ends play mode.
  // Switching windows does not.
  const onBlur = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (next && worldRef.current?.contains(next)) return;
    if (!document.hasFocus()) return;
    exit();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && playing) {
      e.preventDefault();
      if (logOpen) setLogOpen(false);
      else exit();
    }
  };

  // After a mouse click on a HUD button, keyboard control goes back to the world.
  const refocus = (e: MouseEvent) => {
    if (e.detail > 0) canvasRef.current?.focus({ preventScroll: true });
  };

  const touch = (key: "left" | "right" | "jump") => ({
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      gameRef.current?.setTouchKey(key, true);
    },
    onPointerUp: () => gameRef.current?.setTouchKey(key, false),
    onPointerLeave: () => gameRef.current?.setTouchKey(key, false),
    onPointerCancel: () => gameRef.current?.setTouchKey(key, false),
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="world" ref={worldRef} onBlur={onBlur} onKeyDown={onKeyDown}>
      <canvas
        ref={canvasRef}
        className={`world-canvas${playing ? " is-playing" : ""}`}
        tabIndex={playing ? 0 : -1}
        role="application"
        aria-label="Block world mini-game. Move with A and D or the arrow keys, jump with W or Space, hold the mouse button on a block to mine it, right-click to place blocks, Q and E switch blocks, B toggles build mode, Escape exits."
      />
      <div className="world-playzone" ref={zoneRef}>
        {ready && !playing && (
          <div className="world-start">
            <button
              type="button"
              className="btn-primary world-play-button"
              onClick={start}
            >
              ▶ Play the mini-game
            </button>
          </div>
        )}

        {ready && playing && (
          <>
            <div className="world-hud">
              <div className="hud-group">
                <span className="hud-chip" title="Skill ores found">
                  <span
                    className="hud-swatch"
                    style={{ backgroundImage: "url(/textures/ore_cyan.svg)" }}
                    aria-hidden="true"
                  />
                  Skills {stats.oresFound}/{stats.oresTotal}
                </span>
                <button
                  type="button"
                  className="hud-chip hud-button"
                  aria-expanded={logOpen}
                  aria-controls="achievement-log"
                  title="Achievements"
                  onClick={() => setLogOpen((o) => !o)}
                  {...keepFocus}
                >
                  <PixelIcon name="star" size={14} />
                  {unlocked.size}/{ACHIEVEMENT_IDS.length}
                  <span className="visually-hidden"> achievements</span>
                </button>
              </div>
              <div className="hud-group">
                <button
                  type="button"
                  className="hud-chip hud-button"
                  onClick={(e) => {
                    setMuted(!muted);
                    refocus(e);
                  }}
                  aria-pressed={!muted}
                  {...keepFocus}
                >
                  {muted ? "Sound off" : "Sound on"}
                </button>
                <button
                  type="button"
                  className="hud-chip hud-button hud-exit"
                  onClick={exit}
                >
                  ✕ Exit
                </button>
              </div>
            </div>

            {logOpen && (
              <div className="achievement-log game-panel" id="achievement-log">
                <p className="achievement-log-title">
                  Achievements {unlocked.size}/{ACHIEVEMENT_IDS.length}
                </p>
                <ul>
                  {ACHIEVEMENT_IDS.map((id) => (
                    <li
                      key={id}
                      className={unlocked.has(id) ? "is-unlocked" : undefined}
                    >
                      <PixelIcon name="star" size={18} />
                      <span>
                        <strong>{ACHIEVEMENTS[id].title}</strong>
                        <small>{ACHIEVEMENTS[id].desc}</small>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="world-toolbar">
              <div className="world-toolbar-row">
                <button
                  type="button"
                  className={`hud-chip hud-button${stats.mode === "build" ? " is-on" : ""}`}
                  onClick={(e) => {
                    gameRef.current?.toggleMode();
                    refocus(e);
                  }}
                  aria-pressed={stats.mode === "build"}
                  title="Switch between mining and building (B)"
                  {...keepFocus}
                >
                  {stats.mode === "build" ? "Building" : "Mining"}
                </button>
                {stats.selected && (
                  <button
                    type="button"
                    className="hud-chip hud-button"
                    onClick={(e) => {
                      gameRef.current?.cycleSelected(1);
                      refocus(e);
                    }}
                    title="Block to place (Q / E to switch)"
                    {...keepFocus}
                  >
                    <span
                      className="hud-swatch"
                      style={{
                        backgroundImage: `url(/textures/${stats.selected.tex}.svg)`,
                      }}
                      aria-hidden="true"
                    />
                    {stats.selected.name} ×{stats.selected.count}
                  </button>
                )}
              </div>
              <p className="world-controls hint-desktop" aria-hidden="true">
                <kbd>A</kbd>
                <kbd>D</kbd> move · <kbd>W</kbd> jump · hold click to mine ·
                right-click to place · <kbd>Esc</kbd> exit
              </p>
              <p className="world-controls hint-touch" aria-hidden="true">
                Hold a block to mine it
              </p>
            </div>

            <div className="touch-controls" aria-hidden="true">
              <div className="touch-pad">
                <button type="button" tabIndex={-1} {...touch("left")}>
                  ◀
                </button>
                <button type="button" tabIndex={-1} {...touch("right")}>
                  ▶
                </button>
              </div>
              <button type="button" tabIndex={-1} {...touch("jump")}>
                ▲
              </button>
            </div>
          </>
        )}

        <AchievementToasts />
      </div>
    </div>
  );
}
