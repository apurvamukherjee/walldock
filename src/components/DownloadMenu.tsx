import { useEffect, useRef, useState } from "react";
import { fetchFile, guessScreen, savesToPhotos } from "@/lib/browser";
import { downloadsOf, type Offer, type ScreenId, type Wallpaper } from "@/lib/catalogue";
import { CheckIcon, DownloadIcon, LaptopIcon, PhoneIcon } from "./icons";
import styles from "./DownloadMenu.module.css";

const weight = (bytes: number) => (bytes < 1e6 ? `${Math.round(bytes / 1e3)} KB` : `${(bytes / 1e6).toFixed(1)} MB`);
const kind = (offer: Offer) => (offer.name.endsWith(".png") ? "PNG" : "JPEG");

type Saving = { id: ScreenId; part: number; file?: File };

/** One button that lists every size of a wallpaper. Picking a size downloads it. */
export function DownloadMenu({ wallpaper, compact, onSaved }: { wallpaper: Wallpaper; compact?: boolean; onSaved: (offer: Offer) => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState<Saving | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const best = open ? guessScreen() : null;
  /** Opens toward the middle of the page when there is no room on its left. */
  const [side, setSide] = useState<"left" | "right">("right");

  useEffect(() => setSaving(null), [wallpaper, open]);

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>("[data-best], [data-offer]")?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (!open) return;
    if (event.key === "Escape") {
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const rows = [...root.current!.querySelectorAll<HTMLElement>("[data-offer]")];
      const step = event.key === "ArrowDown" ? 1 : -1;
      rows.at((rows.indexOf(document.activeElement as HTMLElement) + step) % rows.length)?.focus();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }

  /** Two taps on an iPhone: the first gets the file, the second opens the share sheet, which only a tap may do. */
  async function saveToPhotos(offer: Offer) {
    if (saving?.file) {
      await navigator.share({ files: [saving.file] }).then(
        () => setOpen(false),
        () => {},
      );
      return;
    }
    if (saving) return;
    setSaving({ id: offer.id, part: 0 });
    try {
      const file = await fetchFile(offer.href, offer.name, (part) => setSaving({ id: offer.id, part }));
      setSaving({ id: offer.id, part: 1, file });
    } catch {
      setSaving(null);
      location.href = offer.href;
    }
  }

  return (
    <div className={styles.root} ref={root} onKeyDown={onKeyDown}>
      <button
        type="button"
        className={compact ? styles.compact : styles.button}
        aria-expanded={open}
        aria-label={compact ? `Download ${wallpaper.title}` : undefined}
        onClick={(event) => {
          setSide(event.currentTarget.getBoundingClientRect().right < 480 && innerWidth > 760 ? "left" : "right");
          setOpen(!open);
        }}
      >
        <DownloadIcon />
        {!compact && "Download"}
      </button>

      {open && (
        <div className={styles.menu} data-side={side}>
          {downloadsOf(wallpaper).map((offer) => {
            const phone = offer.id === "mobile";
            const mine = saving?.id === offer.id ? saving : null;
            return (
              <a
                key={offer.id}
                className={styles.offer}
                href={offer.href}
                download={offer.name}
                data-offer
                data-best={offer.id === best || undefined}
                onClick={(event) => {
                  if (phone && savesToPhotos()) {
                    event.preventDefault();
                    void saveToPhotos(offer);
                    return;
                  }
                  setOpen(false);
                  onSaved(offer);
                }}
              >
                {phone ? <PhoneIcon /> : <LaptopIcon />}
                <span className={styles.words}>
                  <strong>{mine?.file ? "Ready. Tap to save it to Photos" : offer.screen.title}</strong>
                  <span>{mine ? (mine.file ? "Then choose Save Image" : `Getting it, ${Math.round(mine.part * 100)}%`) : offer.screen.fits}</span>
                </span>
                <span className={styles.facts}>
                  {!phone && (
                    <span>
                      {offer.width} × {offer.height}
                    </span>
                  )}
                  <span>
                    {kind(offer)}, {weight(offer.bytes)}
                  </span>
                </span>
                {offer.id === best && (
                  <span className={styles.best} title="Fits this screen">
                    <CheckIcon />
                  </span>
                )}
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
