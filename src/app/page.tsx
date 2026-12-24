import type { Metadata } from "next";
import { Walldock } from "@/components/Walldock";
import { front } from "@/lib/catalogue";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { images: [{ url: front.card, width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};

export default function Home() {
  return <Walldock start={front.slug} />;
}
