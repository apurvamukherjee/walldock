"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { prefersStillness, useOwnDevice } from "@/lib/browser";
import { docked, find, front, libraryOf, viewFor, wallpapers, type Device, type Offer, type Wallpaper } from "@/lib/catalogue";
import { site } from "@/site";
import { Dock } from "./Dock";
import { DownloadMenu } from "./DownloadMenu";
import { LaptopIcon, PhoneIcon } from "./icons";
import { Library } from "./Library";
import { MenuBar } from "./MenuBar";
import { Stage } from "./Stage";
import styles from "./Walldock.module.css";

const hinted = new Set<string>();
/** Fetch a wallpaper before it is asked for, so it is sharp by the time it fills the screen. */
function preload(wallpaper: Wallpaper, device: Device) {
  const view = viewFor(wallpaper, device);
  if (hinted.has(view.jpeg)) return;
  hinted.add(view.jpeg);
  const image = new Image();
  image.sizes = device === "mobile" ? "max(100vw, 47vh)" : "max(100vw, 155vh)";
  image.srcset = view.avif.map(({ src, width }) => `${src} ${width}w`).join(", ");
}

const toTop = (behavior: ScrollBehavior) => scrollTo({ top: 0, behavior });

export function Walldock({ start }: { start: string }) {
  const own = useOwnDevice();
  const [shown, setShown] = useState({ id: 0, wallpaper: find(start)!, from: null as DOMRect | null });
  const [device, setDevice] = useState<Device | null>(null);
  const [alone, setAlone] = useState(false);
  const [raised, setRaised] = useState(false);
  const [over, setOver] = useState(false);
  const [saved, setSaved] = useState<Offer | null>(null);
  const shelf = useRef<HTMLDivElement>(null);

  const { wallpaper } = shown;
  const view = viewFor(wallpaper, device ?? own);
  const framed = device && device !== own && wallpaper[device] ? device : null;

  const show = useCallback((next: Wallpaper, from: DOMRect | null) => {
    setAlone(false);
    setShown((last) => (last.wallpaper.slug === next.slug ? last : { id: last.id + 1, wallpaper: next, from }));
    document.title = `${next.title} · ${site.name}`;
  }, []);

  const pick = useCallback(
    (next: Wallpaper, from: DOMRect) => {
      if (next.slug === wallpaper.slug) return toTop("smooth");
      if (scrollY > 40) setRaised(true);
      show(next, from);
      history.pushState(null, "", `/${next.slug}`);
    },
    [show, wallpaper.slug],
  );

  /** Flick to the next or previous wallpaper, without filling up the Back button. */
  const step = useCallback(
    (by: 1 | -1) => {
      const next = wallpapers.at((wallpapers.indexOf(wallpaper) + by) % wallpapers.length)!;
      show(next, null);
      history.replaceState(null, "", `/${next.slug}`);
    },
    [show, wallpaper],
  );

  /** Changing device swaps the picture on the desktop too. */
  function changeDevice(next: Device) {
    setDevice(next);
    setShown((last) => ({ ...last, id: last.id + 1, from: null }));
  }

  useEffect(() => {
    const back = () => show(find(location.pathname.slice(1)) ?? front, null);
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, [show]);

  /* The menu bar turns solid once anything slides under it. */
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setOver(entry!.intersectionRatio < 1), { rootMargin: "-48px 0px 200px", threshold: 1 });
    watcher.observe(shelf.current!);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || scrollY > 40) return;
      if (event.key === "ArrowRight") step(1);
      else if (event.key === "ArrowLeft") step(-1);
      else if (event.key === "Escape") setAlone(false);
      else if (event.key === " " && !(event.target as HTMLElement).closest("a, button")) setAlone((is) => !is);
      else return;
      event.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [step]);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(null), 9000);
    return () => clearTimeout(timer);
  }, [saved]);

  /* A sideways swipe moves to the next wallpaper. */
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  function onTouchEnd(event: React.TouchEvent) {
    const from = touch.current;
    const to = event.changedTouches[0]!;
    touch.current = null;
    if (!from) return;
    const x = to.clientX - from.x;
    swiped.current = Math.abs(x) > 48 && Math.abs(x) > Math.abs(to.clientY - from.y) * 1.6;
    if (swiped.current) step(x < 0 ? 1 : -1);
  }

  return (
    <div className={styles.root} data-alone={alone} data-tone={view.bottom}>
      <div className={styles.backdrop} data-raised={raised}>
        <Stage
          scene={{ ...shown, framed }}
          onSettled={() => {
            if (raised) toTop("instant");
            setRaised(false);
          }}
        />
      </div>

      <MenuBar
        tone={framed ? "dark" : view.top}
        over={over && !raised}
        onHome={() => toTop(prefersStillness() ? "instant" : "smooth")}
        onHide={() => setAlone(true)}
      />

      <div className={styles.desk}>
        <button
          type="button"
          className={styles.wall}
          aria-label={alone ? "Bring the desktop back" : "Show only the wallpaper"}
          onTouchStart={(event) => (touch.current = { x: event.touches[0]!.clientX, y: event.touches[0]!.clientY })}
          onTouchEnd={onTouchEnd}
          onClick={() => {
            if (!swiped.current) setAlone(!alone);
            swiped.current = false;
          }}
        />
        <div className={styles.shelf} ref={shelf}>
          <div className={styles.about}>
            <h1>{wallpaper.title}</h1>
            <p>
              {libraryOf(wallpaper).title}
              {wallpaper.artist && (
                <>
                  , by{" "}
                  {wallpaper.source ? (
                    <a href={wallpaper.source} rel="noopener" target="_blank">
                      {wallpaper.artist}
                    </a>
                  ) : (
                    wallpaper.artist
                  )}
                </>
              )}
            </p>
          </div>
          <div className={styles.dock}>
            <Dock
              items={docked}
              current={wallpaper.slug}
              onPick={pick}
              onHint={(next) => preload(next, device ?? own)}
              onShowAll={() => document.getElementById("library")!.scrollIntoView({ behavior: prefersStillness() ? "instant" : "smooth" })}
            />
          </div>
          <div className={styles.actions}>
            {wallpaper.macbook && wallpaper.mobile && (
              <button
                type="button"
                className={styles.swap}
                onClick={() => changeDevice((device ?? own) === "macbook" ? "mobile" : "macbook")}
                aria-label={(device ?? own) === "macbook" ? "See it on a phone" : "See it on a MacBook"}
                title={(device ?? own) === "macbook" ? "See it on a phone" : "See it on a MacBook"}
              >
                {(device ?? own) === "macbook" ? <PhoneIcon /> : <LaptopIcon />}
              </button>
            )}
            <DownloadMenu wallpaper={wallpaper} onSaved={setSaved} />
          </div>
        </div>
      </div>

      <Library current={wallpaper} device={device} own={own} onDevice={changeDevice} onPick={pick} onSaved={setSaved} />

      <footer className={styles.footer}>
        {site.name} by {site.by}
      </footer>

      <div className={styles.toast} role="status" data-open={!!saved}>
        {saved && (
          <>
            <strong>Downloading for {saved.screen.title}</strong>
            <span>
              {saved.id === "mobile"
                ? "Open the picture on your phone and set it as wallpaper."
                : "In Finder, Control-click the file and choose Set Desktop Picture."}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
