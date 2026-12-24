import { useEffect, useRef } from "react";
import { prefersStillness } from "@/lib/browser";
import type { Wallpaper } from "@/lib/catalogue";
import { GridIcon } from "./icons";
import styles from "./Dock.module.css";

const REACH = 150; // how far from the pointer tiles still grow, in px
const GROWTH = 0.62; // how much the nearest tile grows

/**
 * Drives the magnification: tiles near the pointer swell and push their
 * neighbours aside. Sizes are worked out from the resting layout, so tiles
 * never chase the pointer.
 */
function useMagnification() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dock = ref.current;
    if (!dock || !matchMedia("(hover: hover) and (pointer: fine)").matches || prefersStillness()) return;

    let pointer = 0,
      strength = 0,
      target = 0,
      frame = 0;
    const paint = () => {
      strength += (target - strength) * 0.22;
      if (Math.abs(target - strength) < 0.004) strength = target;
      const tiles = [...dock.querySelectorAll<HTMLElement>("[data-tile]")];
      const style = getComputedStyle(dock);
      const size = dock.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom); // a tile at rest fills the dock
      const gap = parseFloat(style.columnGap);
      const span = tiles.length * size + (tiles.length - 1) * gap;
      const box = dock.getBoundingClientRect();
      const left = box.x + box.width / 2 - span / 2;
      tiles.forEach((tile, index) => {
        const distance = Math.abs(pointer - (left + index * (size + gap) + size / 2));
        const near = distance < REACH ? Math.cos((distance / REACH) * (Math.PI / 2)) ** 2 : 0;
        tile.style.setProperty("--grow", String(1 + GROWTH * near * strength));
      });
      frame = strength === target ? 0 : requestAnimationFrame(paint);
    };
    const wake = () => (frame ||= requestAnimationFrame(paint));
    const move = (event: PointerEvent) => ((pointer = event.clientX), (target = 1), wake());
    const leave = () => ((target = 0), wake());

    dock.addEventListener("pointermove", move);
    dock.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      dock.removeEventListener("pointermove", move);
      dock.removeEventListener("pointerleave", leave);
    };
  }, []);

  return ref;
}

type Props = {
  items: Wallpaper[];
  current: string;
  onPick: (wallpaper: Wallpaper, from: DOMRect) => void;
  onHint: (wallpaper: Wallpaper) => void;
  onShowAll: () => void;
};

export function Dock({ items, current, onPick, onHint, onShowAll }: Props) {
  const ref = useMagnification();

  useEffect(() => {
    const tile = ref.current?.querySelector<HTMLElement>("[aria-current]");
    const strip = tile?.closest<HTMLElement>("[data-strip]");
    if (tile && strip) strip.scrollTo({ left: tile.offsetLeft - strip.clientWidth / 2 + tile.offsetWidth / 2, behavior: "smooth" });
  }, [current, ref]);

  return (
    <nav className={styles.dock} ref={ref} aria-label="Top wallpapers">
      <div className={styles.strip} data-strip>
        {items.map((wallpaper) => (
          <a
            key={wallpaper.slug}
            href={`/${wallpaper.slug}`}
            className={styles.tile}
            data-tile
            aria-label={wallpaper.title}
            aria-current={wallpaper.slug === current || undefined}
            onPointerEnter={() => onHint(wallpaper)}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              onPick(wallpaper, event.currentTarget.getBoundingClientRect());
            }}
          >
            <img src={wallpaper.tile} alt="" width={240} height={240} draggable={false} />
            <span className={styles.name}>{wallpaper.title}</span>
          </a>
        ))}
      </div>
      <span className={styles.divider} />
      <button type="button" className={styles.tile} data-tile data-all onClick={onShowAll} aria-label="All wallpapers">
        <GridIcon />
        <span className={styles.name}>All wallpapers</span>
      </button>
    </nav>
  );
}
