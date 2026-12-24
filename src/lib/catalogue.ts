import data from "./catalogue.json";
import screens from "../../screens.json";

export type Device = "macbook" | "mobile";
export type Tone = "light" | "dark";
export type ScreenId = keyof typeof screens;

export type Download = { id: ScreenId; href: string; name: string; width: number; height: number; bytes: number };

export type View = {
  width: number;
  height: number;
  avif: { width: number; src: string }[];
  jpeg: string;
  blur: string;
  /** Brightness behind the menu bar, behind the dock and behind the title in the corner. */
  top: Tone;
  bottom: Tone;
  corner: Tone;
  downloads: Download[];
};

export type Wallpaper = {
  slug: string;
  library: string;
  title: string;
  dock: number | null;
  added: string | null;
  artist: string | null;
  source: string | null;
  accent: string;
  tile: string;
  card: string;
  macbook: View | null;
  mobile: View | null;
};

export type Library = { slug: string; title: string };

const catalogue = data as unknown as { libraries: Library[]; wallpapers: Wallpaper[] };

export const { libraries, wallpapers } = catalogue;

/** The front page's picks, in dock order. */
export const docked = wallpapers.filter((wallpaper) => wallpaper.dock !== null).sort((a, b) => a.dock! - b.dock!);

export const front = docked[0] ?? wallpapers[0]!;

export const find = (slug: string) => wallpapers.find((wallpaper) => wallpaper.slug === slug);

export const libraryOf = (wallpaper: Wallpaper) => libraries.find((library) => library.slug === wallpaper.library)!;

/** The version made for a device, or the other one when that is all there is. */
export const viewFor = (wallpaper: Wallpaper, device: Device): View => (wallpaper[device] ?? wallpaper.macbook ?? wallpaper.mobile)!;

/** Every file on offer: smaller MacBooks, bigger MacBooks, mobile. */
export const downloadsOf = (wallpaper: Wallpaper) =>
  [...(wallpaper.macbook?.downloads ?? []), ...(wallpaper.mobile?.downloads ?? [])].map((download) => ({
    ...download,
    screen: screens[download.id],
  }));

export type Offer = ReturnType<typeof downloadsOf>[number];
