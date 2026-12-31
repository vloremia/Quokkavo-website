# Quokkavo website

A static landing page for Quokkavo with a four-question French lesson, language previews, app walkthrough, FAQ, support page and privacy policy. All fonts, screenshots, artwork, scripts and styles are hosted locally. The demo runs entirely in memory.

## Preview

Use Node.js 20 or newer. The build and preview server use only Node’s standard library.

```sh
npm start
```

Open [the preview](http://127.0.0.1:4173/). The preview server serves only `dist/` on the loopback interface. Restart after editing the templates in `src/`.

## Deploy

1. Set `SITE_URL` to the final public HTTPS base URL, including a trailing slash. It supplies canonical links and absolute social image URLs. Leave it unset for a local preview.
2. Run `npm run build` from the repository root. The static output directory is `dist/`. On a static hosting provider, use Node 20 or newer and these build and output settings.
3. Serve the contents of `dist/` over HTTPS at that base URL. Enable directory indexes for `index.html`. Preserve the direct paths `/privacy.html` and `/support.html`. No login, geographic restrictions, or single-page app fallback should be needed.
4. Open all three URLs in a signed-out browser. Check that the support and privacy links load the correct pages and that the contact email is correct. Use the public privacy URL on both stores and the support URL on the App Store.

For example, replace the illustrative domain before building.

```sh
SITE_URL=https://example.org/ npm run build
```

The homepage links to both public listings by default. Set a build variable to override a listing URL, or set it to an empty string to show a coming-soon message for that platform.

| Variable | Accepted listing |
| --- | --- |
| `APP_STORE_URL` | Public apps.apple.com page for Quokkavo, ID 6850140590 |
| `GOOGLE_PLAY_URL` | Public play.google.com store details page for com.cebuano.quokkavo |

The build checks the URL format and app identifier. Verify availability in the intended markets before enabling a badge. No credentials belong in the site settings.

## Tests

```sh
npm ci
npx playwright install chromium webkit
npm test
BROWSER=webkit npm test
```

Tests cover the responsive menu, internal links, FAQ, languages, direct page loads, keyboard focus, locked answers, all answer choices, score and bonus calculations, retries, supported store link combinations and generated metadata. They run at widths of 360, 600, 768 and 1440 pixels.

## Assets

Quokkavo artwork and screenshots come from the mobile app. The local Inter and Nunito web fonts are distributed under the [SIL Open Font License](assets/fonts/OFL.txt). The official [App Store](https://developer.apple.com/app-store/marketing/guidelines/) and [Google Play](https://play.google.com/intl/en_us/badges/) badges are reserved for links to their respective listings.
