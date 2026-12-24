import type { Tone } from "@/lib/catalogue";
import { useNow } from "@/lib/time";
import styles from "./LockScreen.module.css";

/** The date and clock a phone puts over its wallpaper. Fills its parent. */
export function LockScreen({ tone }: { tone: Tone }) {
  const now = useNow();
  if (!now) return null;
  const time = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[ap]m$/i, "");
  return (
    <div className={styles.lock} data-tone={tone} aria-hidden="true">
      <span className={styles.date}>{now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</span>
      <span className={styles.time}>{time}</span>
    </div>
  );
}
