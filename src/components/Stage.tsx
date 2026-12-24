import { useLayoutEffect, useRef, useState } from "react";
import { prefersStillness } from "@/lib/browser";
import { viewFor, type Device, type Wallpaper } from "@/lib/catalogue";
import { LockScreen } from "./LockScreen";
import { Picture } from "./Picture";
import styles from "./Stage.module.css";

export type Scene = {
  /** Goes up by one each time something new is shown. */
  id: number;
  wallpaper: Wallpaper;
  /** Set when showing a version meant for another screen, which then appears inside that screen. */
  framed: Device | null;
  /** The thumbnail it grows out of. Without one it fades in. */
  from: DOMRect | null;
};

const FULL = { macbook: "max(100vw, 155vh)", mobile: "max(100vw, 47vh)" };

/** Keyframes that take a full-screen layer from a thumbnail's place to the whole screen. */
function growth(from: DOMRect, width: number, height: number): Keyframe[] {
  const scale = Math.max(from.width / width, from.height / height);
  const insetX = (width - from.width / scale) / 2;
  const insetY = (height - from.height / scale) / 2;
  const x = from.x + from.width / 2 - width / 2;
  const y = from.y + from.height / 2 - height / 2;
  return [
    { transform: `translate(${x}px, ${y}px) scale(${scale})`, clipPath: `inset(${insetY}px ${insetX}px round ${12 / scale}px)`, opacity: 0 },
    { opacity: 1, offset: 0.12 },
    { transform: "none", clipPath: "inset(0px 0px round 0px)", opacity: 1 },
  ];
}

type LayerProps = { scene: Scene; entering: boolean; raised: boolean; onDone: () => void };

function Layer({ scene, entering, raised, onDone }: LayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(!entering);
  const { wallpaper, framed, from } = scene;

  useLayoutEffect(() => {
    const layer = ref.current;
    if (!entering || !layer) return;
    const grows = from && !prefersStillness();
    const animation = layer.animate(grows ? growth(from, layer.offsetWidth, layer.offsetHeight) : [{ opacity: 0 }, { opacity: 1 }], {
      duration: grows ? 640 : 320,
      easing: "cubic-bezier(.32, .72, 0, 1)",
      fill: "backwards",
    });
    animation.finished.then(onDone, () => {});
    return () => animation.cancel();
    // A layer plays its entrance once, when it is added.
  }, []);

  const view = viewFor(wallpaper, framed ?? "macbook");
  const picture = (
    <div className={styles.picture} data-loaded={loaded}>
      <Picture
        wallpaper={wallpaper}
        device={framed}
        sizes={framed ? { macbook: "92vw", mobile: "40vh" } : FULL}
        alt={wallpaper.title}
        eager
        onLoad={() => setLoaded(true)}
      />
    </div>
  );

  return (
    <div ref={ref} className={styles.layer} data-raised={raised} style={{ "--blur": `url(${view.blur})` } as React.CSSProperties}>
      {framed ? (
        <div className={styles.frame} data-device={framed}>
          {picture}
          {framed === "mobile" && <LockScreen tone={view.top} />}
        </div>
      ) : (
        <>
          {picture}
          <div className={styles.phoneOnly}>
            <LockScreen tone={viewFor(wallpaper, "mobile").top} />
          </div>
        </>
      )}
    </div>
  );
}

type Props = {
  scene: Scene;
  /** Show the arriving wallpaper in front of the library rather than behind it. */
  raised: boolean;
  onSettled: () => void;
};

/** The wallpaper behind everything. Give it a new scene and it moves there, then tells you it has settled. */
export function Stage({ scene, raised, onSettled }: Props) {
  const [layers, setLayers] = useState([scene]);
  if (layers.at(-1)!.id !== scene.id) setLayers([...layers, scene]);

  return layers.map((layer) => (
    <Layer
      key={layer.id}
      scene={layer}
      entering={layer.id > 0}
      raised={raised && layer.id === scene.id}
      onDone={() => {
        setLayers((all) => all.filter((other) => other.id >= layer.id));
        onSettled();
      }}
    />
  ));
}
