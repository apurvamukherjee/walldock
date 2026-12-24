import { libraries, type Tone } from "@/lib/catalogue";
import { useNow } from "@/lib/time";
import { site } from "@/site";
import { AppearanceIcon, EyeIcon, Mark } from "./icons";
import styles from "./MenuBar.module.css";

function switchAppearance() {
  const { dataset } = document.documentElement;
  const current = dataset.appearance ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  dataset.appearance = current === "dark" ? "light" : "dark";
  localStorage.setItem("appearance", dataset.appearance);
}

type Props = {
  tone: Tone;
  /** True once the page has scrolled beneath the bar. */
  over: boolean;
  onHome: () => void;
  onHide: () => void;
};

export function MenuBar({ tone, over, onHome, onHide }: Props) {
  const now = useNow();
  return (
    <header className={styles.bar} data-tone={tone} data-over={over}>
      <button type="button" className={styles.app} onClick={onHome}>
        <Mark />
        <strong>{site.name}</strong>
        <span>by {site.by}</span>
      </button>
      <nav className={styles.menus} aria-label="Libraries">
        {libraries.map((library) => (
          <a key={library.slug} href={`#${library.slug}`}>
            {library.title}
          </a>
        ))}
      </nav>
      <div className={styles.status}>
        {!over && (
          <button type="button" onClick={onHide} aria-label="Show only the wallpaper" title="Only the wallpaper">
            <EyeIcon />
          </button>
        )}
        <button type="button" onClick={switchAppearance} aria-label="Switch between light and dark" title="Light or dark">
          <AppearanceIcon />
        </button>
        <time className={styles.clock} suppressHydrationWarning>
          {now &&
            `${now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }).replace(",", "")}  ${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`}
        </time>
      </div>
    </header>
  );
}
