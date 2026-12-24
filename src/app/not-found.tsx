import { site } from "@/site";

export default function NotFound() {
  return (
    <main className="missing">
      <h1>No wallpaper at this address</h1>
      <p>It may have been renamed. Everything on {site.name} is on the front page.</p>
      <a href="/">See all wallpapers</a>
    </main>
  );
}
