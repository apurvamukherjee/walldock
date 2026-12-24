import type { Metadata } from "next";
import { Walldock } from "@/components/Walldock";
import { find, wallpapers } from "@/lib/catalogue";
import { site } from "@/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => wallpapers.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const wallpaper = find((await params).slug)!;
  const description = `${wallpaper.title}, a wallpaper from ${site.name} by ${site.by}. Free to download at full resolution.`;
  return {
    title: wallpaper.title,
    description,
    alternates: { canonical: `/${wallpaper.slug}` },
    openGraph: { title: wallpaper.title, description, images: [{ url: wallpaper.card, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function WallpaperPage({ params }: Props) {
  return <Walldock start={(await params).slug} />;
}
