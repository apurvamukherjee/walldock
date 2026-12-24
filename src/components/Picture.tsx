import { NARROW } from "@/lib/browser";
import { viewFor, type Device, type View, type Wallpaper } from "@/lib/catalogue";

const srcSet = (view: View) => view.avif.map(({ src, width }) => `${src} ${width}w`).join(", ");

type Props = {
  wallpaper: Wallpaper;
  /** Leave out to follow the screen: mobile when narrow, MacBook otherwise. */
  device?: Device | null;
  /** How wide the picture is drawn, per device, in `sizes` syntax. */
  sizes: Record<Device, string>;
  alt?: string;
  eager?: boolean;
  onLoad?: () => void;
};

export function Picture({ wallpaper, device, sizes, alt = "", eager, onLoad }: Props) {
  const main = device ?? "macbook";
  const view = viewFor(wallpaper, main);
  return (
    <picture>
      {!device && wallpaper.mobile && <source media={NARROW} type="image/avif" srcSet={srcSet(wallpaper.mobile)} sizes={sizes.mobile} />}
      {!device && wallpaper.mobile && <source media={NARROW} srcSet={wallpaper.mobile.jpeg} />}
      <source type="image/avif" srcSet={srcSet(view)} sizes={sizes[main]} />
      <img
        src={view.jpeg}
        width={view.width}
        height={view.height}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        decoding="async"
        draggable={false}
        onLoad={onLoad}
      />
    </picture>
  );
}
