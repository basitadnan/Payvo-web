# Payvo — website

The landing page for **Payvo**, the Android ledger that reads Easypaisa and NayaPay
notifications. Static HTML/CSS/JS, no build step, no framework — open `index.html`
and it runs.

The design is lifted from the app itself: `Color.kt` / `Theme.kt` for the palette
(ledger paper + jade, OLED dark, the four accent colours), `PayvoShapes` for the
28 / 14 / pill radius set, and the launcher mark for the brand.

## Structure

```
index.html              landing page
privacy.html            privacy policy
terms.html              terms of use
update.json             release manifest — read by the app AND the site
Payvo-v1.3.0.apk        current signed release
favicon.svg             app launcher tile
site.webmanifest        installable-site manifest
robots.txt
assets/
  css/tokens.css        design tokens (light/dark, accents, spacing, radius, motion)
  css/base.css          reset, type scale, buttons, chips, cards, reveal
  css/app.css           section styles
  js/site.js            nav, theme/accent, hero loop, demo engine, manifest fetch
  brand/mark.svg        launcher glyph on its own
  og.png                social card (1200×630)
  icon-192.png, icon-512.png, apple-touch-icon.png
```

## Preview locally

```bash
python -m http.server 8123
# then open http://127.0.0.1:8123/
```

A static server (not `file://`) is needed so `fetch('update.json')` works.

## Releasing a new version

1. In the app repo, bump `versionCode` / `versionName`, build the signed APK.
2. Copy it here as `Payvo-v<version>.apk` and delete the previous one.
3. Update `update.json`: `versionCode`, `versionName`, `apkUrl`, `notes`,
   `sizeBytes`. The app reads the first four; the site reads all five.
4. Point the download button in `index.html` (`#apk-link`) and the two static
   fallbacks at the new filename.
5. Commit and push.

The page also reads `update.json` at runtime, so the version chip, release notes
and APK meta line update themselves once the manifest is right.

## Design notes

- **Light is the default** (warm `#f6f4ef` paper); dark is the app's OLED scheme.
  A stored choice is applied before first paint by the inline script in `<head>`.
- **Accents** — Jade, Indigo, Amber, Rose — mirror the in-app Accent picker and
  live on `data-accent` on `<html>`. The hero gradient stays jade on every accent
  because the app's `heroGradient` is fixed to `LedgerJade`.
- **No GSAP, no Tailwind.** Motion is CSS transitions plus a small
  `IntersectionObserver` reveal; everything respects `prefers-reduced-motion`.
- Phone mockups are `aria-hidden`; their meaning is carried by captions and
  visually-hidden text.

## License

Noncommercial — clone freely, commercial use reserved. See `LICENSE`.
