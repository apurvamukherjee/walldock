<h1 align="center">Walldock</h1>

<p align="center"><b>wallpapers you try on first.</b><br>
<sub>For MacBook and mobile, by Apurva · free at full resolution</sub></p>

<p align="center">
  <a href="https://walldock.vercel.app"><img src="https://img.shields.io/badge/open-walldock.vercel.app-111111?style=for-the-badge" alt="Open walldock.vercel.app"></a>
</p>

<p align="center"><a href="https://walldock.vercel.app"><img src="docs/hero.webp" width="100%" alt="Walldock on a laptop and a phone. The laptop shows The Coder full screen with a dock of wallpapers under it, the phone shows Hooded Figure as a lock screen"></a></p>

<br>

<h3 align="center">pick one in the dock. it becomes the desktop.</h3>

<p align="center"><img src="docs/dock.webp" width="100%" alt="A pointer slides along the dock, the icons swell under it, and each wallpaper it clicks grows out of the dock to fill the screen"></p>

<p align="center">Menu bar, dock and all, so you see it the way you'll live with it.<br>Arrow keys flick through. Space hides everything but the wallpaper.</p>

<br>

<h3 align="center">on a phone, it's your lock screen.</h3>

<p align="center"><img src="docs/phones.webp" width="92%" alt="Three phones showing The Coder, Hooded Figure and Wellcome Back as lock screens, with the time above them"></p>

<br>

<h3 align="center">one button. your screen's size.</h3>

<p align="center"><img src="docs/download.webp" width="78%" alt="The download menu: MacBook 13 and 14 inch at 3024 by 1986, MacBook 15 and 16 inch at 3840 by 2486, and mobile"></p>

<div align="center">

| For | Size |
|:--|:--|
| **MacBook 13″ and 14″**<br>Air 13″, Pro 14″, Neo | 3024 × 1986 |
| **MacBook 15″ and 16″**<br>Air 15″, Pro 16″ | 3840 × 2486, the untouched original |
| **Mobile**<br>any phone | one file, full size |

</div>

<br>

<h3 align="center">art.</h3>

<p align="center">
  <a href="https://walldock.vercel.app/hooded-figure"><img src="docs/hooded-figure.webp" width="32.5%" alt="Hooded Figure"></a>
  <a href="https://walldock.vercel.app/the-coder"><img src="docs/the-coder.webp" width="32.5%" alt="The Coder"></a>
  <a href="https://walldock.vercel.app/halftone-skull"><img src="docs/halftone-skull.webp" width="32.5%" alt="Halftone Skull"></a>
</p>

<h3 align="center">quotes.</h3>

<p align="center">
  <a href="https://walldock.vercel.app/dont-quit"><img src="docs/dont-quit.webp" width="49%" alt="Don't Quit"></a>
  <a href="https://walldock.vercel.app/wellcome-back"><img src="docs/wellcome-back.webp" width="49%" alt="Wellcome Back"></a>
  <a href="https://walldock.vercel.app/fail-better"><img src="docs/fail-better.webp" width="49%" alt="Fail Better"></a>
  <a href="https://walldock.vercel.app/time-to-create"><img src="docs/time-to-create.webp" width="49%" alt="Time to Create"></a>
</p>

<p align="center"><sub>Click one to try it on. More on the way, slowly.</sub></p>

<br>

<h3 align="center">light or dark, like your Mac.</h3>

<p align="center"><img src="docs/library.webp" width="100%" alt="The library window split down the middle, light on the left and dark on the right"></p>

<br>

---

## Add a wallpaper

```sh
npm run add -- --library art --title "Hooded Figure" --macbook ~/mac.png --mobile ~/phone.png
```

Commit, push, done. The previews, both MacBook sizes, the colours and the page make themselves.

<details>
<summary><b>What it needs, and the extras</b></summary>
<br>

The MacBook picture has to be at least 3472 × 2266 and the mobile one at least 1170 × 2532. Anything smaller stops the build and says which file and why.

- `--dock 3` puts it third in the dock on the front page.
- `--artist "Name"` and `--source https://…` credit someone else's work.
- A new library name makes a new library.

The command only makes a folder, so you can do it by hand too:

```
wallpapers/
  art/
    library.json          { "title": "Art", "order": 1 }
    hooded-figure/
      macbook.png
      mobile.png
      about.json          { "title": "Hooded Figure", "added": "2026-12-25", "dock": 1 }
```

</details>

<details>
<summary><b>Run it</b></summary>
<br>

```sh
npm install
npm run dev
npm test        # the part that turns pictures into downloads and previews
```

Next.js, exported as plain files. The name and description are in `src/site.ts`, the MacBook sizes in `screens.json`.

</details>
