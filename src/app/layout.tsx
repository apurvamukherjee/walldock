import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/opsz.css";
import { site } from "@/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} by ${site.by}`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
};

export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover" };

/** Sets the chosen appearance before the first paint. */
const appearance = `try{const a=localStorage.getItem("appearance");if(a)document.documentElement.dataset.appearance=a}catch{}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearance }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
