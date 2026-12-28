# Test and publish

## Run on a phone

**In the phone's browser:** run `pnpm dev` and open the "Network" address it prints on a phone in the same Wi-Fi.

**As an app:** run this after every change to the web code.

```bash
pnpm cap:sync
```

- **iOS** needs a Mac with Xcode. `pnpm cap:ios`, pick a simulator or your iPhone, press Run. For a real iPhone, choose your team once under *Signing & Capabilities*. Runs on iOS 16 and newer.
- **Android** needs Android Studio with JDK 21 or newer. `pnpm cap:android`, pick a device, press Run. Meant for Android 8 and newer. So far the Android app has been tried on a Samsung phone with Android 17, the iOS app in the simulator.

Commit the `android/` and `ios/` folders: they are ordinary projects that you may edit. The web files copied into them are ignored by git.

## Check your changes

`pnpm ready` checks format, likely mistakes and types, runs the tests and makes a build. Vite+ remembers which files each step has read, and skips the steps whose files have not changed. If it complains about the format, run `pnpm format`.

The steps one by one:

| Command | What it does |
| --- | --- |
| `pnpm ready` | Everything below up to `build` in one go. Run it before you commit |
| `pnpm format` | Formats the code |
| `pnpm lint` | Looks for likely mistakes |
| `pnpm check` | Type check, including `.svelte` files |
| `pnpm test` | Tests of the game rules |
| `pnpm build` | Production build into `build/` |
| `pnpm preview` | Serves that build locally |

**Tests** sit next to the code they check, like `sudokuLogic.test.ts`. They cover both games, their saves and the `EventBus`. `vp test watch` repeats them while you type.

**On GitHub** two workflows run by themselves:

- `check.yml` does the same as `pnpm ready` for every push to `main` and every pull request.
- `android.yml` builds the Android app when the native project or the packages change. The finished `.apk` can be downloaded from the run's page, so you can try it on a phone without Android Studio. You can also start it by hand under *Actions*.

To do without them, delete `.github/workflows`.

## Publish

**Web.** `pnpm build` produces static files in `build/` that any static host can serve. There is one file per page, so the host has to answer `/sudoku` with `sudoku.html`, and unknown addresses with `404.html`. GitHub Pages, Cloudflare Pages and Netlify do that by themselves. Elsewhere look for a setting such as “clean URLs”. Without apps you can delete `android/`, `ios/` and `.github/workflows/android.yml`.

**App stores.** Before the first release:

- [ ] Your own app ID, name and icon ([Start your own project](your-own-app.md#start-your-own-project))
- [ ] Your own ad IDs, or no ads ([Ads](ads-and-purchase.md#ads))
- [ ] The product in both stores, or no purchase ([In-app purchase](ads-and-purchase.md#in-app-purchase))
- [ ] The version number: `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in Xcode, `versionName` and `versionCode` in `android/app/build.gradle`
- [ ] `pnpm ready && pnpm cap:sync`
- [ ] The licenses: the build collects those of the bundled packages in `build/licenses.md`, which is also part of the apps. Link to `/licenses.md` from your credits or settings
- [ ] iOS: *Product → Archive* in Xcode, then upload
- [ ] Android: *Build → Generate Signed App Bundle* in Android Studio, then upload the `.aab`. Keep the signing key out of the repository; `*.jks` and `*.keystore` are ignored.
