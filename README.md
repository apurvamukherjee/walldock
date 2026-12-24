# Walldock by Apurva

![Walldock on a MacBook: a wallpaper fills the screen, with a dock of wallpapers along the bottom](docs/walldock.jpg)

Wallpapers for MacBook and mobile, free to download at full resolution.

The site is a desktop. Pick a wallpaper in the dock and it becomes the desktop, so you see it the way you would use it. On a phone, the site is the lock screen.

- **MacBook 13″ and 14″**: 3024 × 1986, for Air 13″, Pro 14″ and Neo
- **MacBook 15″ and 16″**: the full original, 3840 × 2486, for Air 15″ and Pro 16″
- **Mobile**: one file for any phone

Click the wallpaper to clear the desktop, use the arrow keys to flick through, and press Space for only the wallpaper.

## Add a wallpaper

```bash
npm run add -- --library anime --title "Last Train Home" --macbook ~/mac.png --mobile ~/phone.png
```

Then commit and push. The site makes the previews, both MacBook sizes, the colours and the page by itself.

One MacBook picture is enough for both sizes. It has to be at least 3472 × 2266, and a mobile one at least 1170 × 2532. A smaller picture stops the build with a message that says which file and why.

Optional extras are `--artist "Name"` and `--source https://…` for someone else's work, and `--dock 3` for a place in the dock on the front page.

The command only makes a folder, so you can also do it by hand:

```
wallpapers/
  anime/
    library.json          { "title": "Anime", "order": 1 }
    last-train-home/
      macbook.png
      mobile.png
      about.json          { "title": "Last Train Home", "added": "2026-12-25", "dock": 1 }
```

A new folder in `wallpapers/` is a new library.

## Run it

```bash
npm install
npm run dev
```

`npm test` checks the part that turns pictures into downloads and previews.

The name, the byline and the description are in `src/site.ts`. MacBook sizes are in `screens.json`.
