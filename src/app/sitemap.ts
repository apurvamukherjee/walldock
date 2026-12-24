import type { MetadataRoute } from "next";
import { wallpapers } from "@/lib/catalogue";
import { site } from "@/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url }, ...wallpapers.map(({ slug, added }) => ({ url: `${site.url}/${slug}`, lastModified: added ?? undefined }))];
}
