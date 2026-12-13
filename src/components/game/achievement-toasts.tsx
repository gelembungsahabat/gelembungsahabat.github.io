import { useEffect, useState } from "react";
import { ACHIEVEMENTS, onUnlock, type AchievementId } from "../../game/achievements";
import { play } from "../../game/sfx";
import { PixelIcon } from "./pixel-icon";

type Item = { key: number; id: AchievementId };

let counter = 0;

/** Achievement popups. Rendered inside the world, so they stay in the game's context. */
export function AchievementToasts() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const off = onUnlock((id) => {
      const key = ++counter;
      setItems((s) => [...s.slice(-1), { key, id }]);
      play("achieve");
      const t = setTimeout(() => {
        timers.delete(t);
        setItems((s) => s.filter((i) => i.key !== key));
      }, 3600);
      timers.add(t);
    });
    return () => {
      off();
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div className="achievement-stack" aria-live="polite">
      {items.map(({ key, id }) => (
        <div key={key} className="achievement-toast">
          <PixelIcon name="star" size={26} />
          <div>
            <span className="achievement-kicker">Achievement</span>
            <span className="achievement-title">{ACHIEVEMENTS[id].title}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
