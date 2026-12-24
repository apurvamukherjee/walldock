import { libraries, viewFor, wallpapers, type Device, type Offer, type Wallpaper } from "@/lib/catalogue";
import { DownloadMenu } from "./DownloadMenu";
import { Picture } from "./Picture";
import styles from "./Library.module.css";

const SIZES = { macbook: "(max-width: 760px) 92vw, (max-width: 1100px) 44vw, 400px", mobile: "(max-width: 760px) 44vw, 220px" };

type Props = {
  current: Wallpaper;
  /** Which version to show; null follows the screen. */
  device: Device | null;
  own: Device;
  onDevice: (device: Device) => void;
  onPick: (wallpaper: Wallpaper, from: DOMRect) => void;
  onSaved: (offer: Offer) => void;
};

/** Every wallpaper, library by library, in a window that slides up over the desktop. */
export function Library({ current, device, own, onDevice, onPick, onSaved }: Props) {
  const tint = <div className={styles.tint} style={{ backgroundImage: `url(${viewFor(current, own).blur})` }} />;
  return (
    <main className={styles.window} id="library" data-device={device ?? "auto"}>
      {tint}

      <div className={styles.toolbar}>
        <div className={styles.cover}>{tint}</div>
        <h2>Wallpapers</h2>
        <div className={styles.segments} role="group" aria-label="Show wallpapers for">
          {(["macbook", "mobile"] as const).map((option) => (
            <button key={option} type="button" aria-pressed={(device ?? own) === option} onClick={() => onDevice(option)}>
              {option === "macbook" ? "MacBook" : "Mobile"}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.libraries}>
        {libraries.map((library) => (
          <section key={library.slug} id={library.slug} className={styles.library}>
            <h3>{library.title}</h3>
            <ul className={styles.grid}>
              {wallpapers
                .filter((wallpaper) => wallpaper.library === library.slug)
                .map((wallpaper) => (
                  <li
                    key={wallpaper.slug}
                    data-current={wallpaper.slug === current.slug || undefined}
                    style={{ "--accent": wallpaper.accent } as React.CSSProperties}
                  >
                    <a
                      href={`/${wallpaper.slug}`}
                      className={styles.shot}
                      onClick={(event) => {
                        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                        event.preventDefault();
                        onPick(wallpaper, event.currentTarget.getBoundingClientRect());
                      }}
                    >
                      <Picture wallpaper={wallpaper} device={device} sizes={SIZES} alt="" />
                      <span className={styles.title}>{wallpaper.title}</span>
                    </a>
                    <div className={styles.save}>
                      <DownloadMenu wallpaper={wallpaper} compact onSaved={onSaved} />
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
