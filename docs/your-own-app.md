# Make it your own

## Start your own project

1. On GitHub choose **Use this template → Create a new repository**, then clone it and run `pnpm install`.

2. Give it your own name and app ID. The app ID identifies your app in the stores and cannot change after the first release. Use letters, digits and dots only.

   ```bash
   export APP_ID=com.acme.mygame APP_NAME="My Game" PACKAGE=my-game

   git grep -liE 'game[ -]?starter' -- ':!*.md' | xargs perl -pi -e \
     's/(com\.example\.gamestarter)|((Web & Mobile )?Game Starter( Kit)?)|web-mobile-game-starter-kit/$1 ? $ENV{APP_ID} : $2 ? $ENV{APP_NAME} : $ENV{PACKAGE}/ge'

   JAVA=android/app/src/main/java
   mkdir -p "$JAVA/$(echo $APP_ID | tr . /)"
   git mv $JAVA/com/example/gamestarter/MainActivity.java "$JAVA/$(echo $APP_ID | tr . /)/"
   ```

   The README and the guides in `docs` describe the starter kit. Replace them with your own text.

3. Check that everything still works: `pnpm check && pnpm cap:sync`.

4. Choose your [colours and languages](#colours-dark-mode-and-languages), and enter your address for [search engines and AI](#search-engines-and-ai).

5. Replace the logo, a browser window and a phone for now:

   | Where | File |
   | --- | --- |
   | Web | `static/favicon.svg` |
   | Link previews | `static/social.png`, 1200 × 630 pixels |
   | iOS | `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`, 1024 × 1024 pixels without transparency |
   | Android | `ic_launcher_foreground.xml` and `ic_launcher_monochrome.xml` in `drawable`, and `values/ic_launcher_background.xml`, all in `android/app/src/main/res`. In Android Studio, *New → Image Asset* makes them from your picture |

   The launch screen needs no picture: it is plain paper colour on iOS, and Android puts your icon on it.

6. Decide about [ads](ads-and-purchase.md#ads) and the [purchase](ads-and-purchase.md#in-app-purchase): put in your own IDs, or remove them.

## Colours, dark mode and languages

**Colours and the display font** are in the `@theme` block of `src/app.css`, with the dark values right below it. Use the names, not the values: `bg-paper`, `text-ink`, `border-rule`. If you change the paper colour, change it in the places CSS can't reach too:

| Where | File |
| --- | --- |
| Pixi's background and the browser bar | `src/lib/engine/theme.ts` |
| iOS launch screen | `ios/App/App/Assets.xcassets/Paper.colorset` |
| Android launch screen | `colors.xml` in `values` and `values-night` in `android/app/src/main/res` |

Each game's own colour is in its `info.ts`; it stays the same in both modes.

**Dark mode** follows the device until the player chooses light or dark in the lobby.

**Languages** follow the device too, with English for all others. To add one, list it in `LOCALES` in `src/lib/i18n.svelte.ts` and in `CFBundleLocalizations` in `ios/App/App/Info.plist`, then run `pnpm check`: it names every text that still needs a translation. To keep only English, take `tr` out of both and out of every `messages.ts`, and leave an empty `{}` there.

## Search engines and AI

Most AI assistants and link previews don't run JavaScript, so the build writes the title, description and text of every page into its HTML. It takes them from the texts you already have: `APP_NAME`, the lobby's `intro` in `src/lib/messages.ts`, and the `title` and `description` in each game's `messages.ts`. A new game appears there by itself, and in `sitemap.xml` and `llms.txt`.

1. Enter the address of your web version as `SITE_URL` in `src/lib/app.ts`. Without it there are no canonical links, no preview picture and an empty sitemap.
2. Write descriptions that say what the player does. They are what people see in search results.
3. Hand in `/sitemap.xml` at Google Search Console and Bing Webmaster Tools.

The pages are written in English. The app still follows the language of the device. To change what is written, see `src/lib/seo.ts`.
