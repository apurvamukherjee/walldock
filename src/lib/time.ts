import { useSyncExternalStore } from "react";

/** The visitor's own time, ticking on the minute; null until the page is live. */
export function useNow() {
  const minute = useSyncExternalStore(
    (changed) => {
      let timer: ReturnType<typeof setTimeout>;
      const wait = () => (timer = setTimeout(() => (changed(), wait()), 60_000 - (Date.now() % 60_000) + 20));
      wait();
      return () => clearTimeout(timer);
    },
    () => Math.floor(Date.now() / 60_000),
    () => 0,
  );
  return minute ? new Date(minute * 60_000) : null;
}
