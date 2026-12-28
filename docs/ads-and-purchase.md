# Ads and the in-app purchase

## Ads

AdMob runs in the Android and iOS apps only; the web build never loads it.

- **Rewarded:** a Sudoku hint costs an ad. On the web hints are free.
- **Interstitial:** may appear when a new game starts after a solved one, at most every 2 minutes. Never when an unfinished game is thrown away.
- **No ad loaded:** the hint button is disabled and new games start right away.
- **Ads removed:** a player who bought [Remove ads](#in-app-purchase) gets no ads, and hints are free.

The kit uses Google's public demo IDs, which only show test ads.

**To use your own**

1. Create the app and its ad units in AdMob. Put the unit IDs into `src/lib/platform/ads.svelte.ts` and the app IDs into `ios/App/App/Info.plist` (`GADApplicationIdentifier`) and `android/app/src/main/res/values/strings.xml` (`admob_app_id`).
2. Publish a GDPR message in AdMob. The app shows it at launch where it is required. You still have to add a button that calls `AdMob.showPrivacyOptionsForm()`.
3. Add the full `SKAdNetworkItems` list from [Google's iOS guide](https://developers.google.com/admob/ios/quick-start#update_your_infoplist) to `Info.plist`.
4. For personalised ads on iOS, add `NSUserTrackingUsageDescription` and an App Tracking Transparency prompt. The app does not ask for tracking now.

**To remove them**

Remove the [purchase](#in-app-purchase) as well, or give it something else to sell.

1. Run `pnpm remove @capacitor-community/admob` and delete `src/lib/platform/ads.svelte.ts`.
2. Run `pnpm check` and delete what the errors point to. In `GameStage` that is the line with `setPaused`. In the games it means: hints are free everywhere, and new games start without waiting.
3. Delete `GADApplicationIdentifier` and `SKAdNetworkItems` from `Info.plist`, `admob_app_id` from `strings.xml`, and the `com.google.android.gms.ads.APPLICATION_ID` entry from `AndroidManifest.xml`.
4. Run `pnpm cap:sync`.

## In-app purchase

The lobby offers one example product: a one-time purchase that removes the ads. It talks to the App Store and Google Play directly through [`@capgo/native-purchases`](https://github.com/Cap-go/capacitor-native-purchases), so it needs no server and no third-party account. The offer appears only in the apps, and only once the store knows the product.

**To sell it**

1. App Store Connect: create a **non-consumable** with the product ID `remove_ads`, and sign the agreement for paid apps.
2. Play Console: create a **one-time product** with the same ID and activate it. Google only answers once a build with billing has been uploaded to a test track.
3. Keep the *Restore purchase* button. Apple requires one.

**To try it without the App Store:** start the app from Xcode. The project uses `ios/App/Products.storekit`, a stand-in store with the product in it, and nothing is charged. *Debug → StoreKit → Manage Transactions* undoes a purchase.

**To sell something else,** follow `src/lib/platform/purchases.svelte.ts`. Ownership is read from the store on the device, which is fine for removing ads. Anything worth cheating for, such as coins or a subscription, should be checked on a server.

**To remove it**

1. Run `pnpm remove @capgo/native-purchases` and delete `src/lib/platform/purchases.svelte.ts`.
2. Run `pnpm check` and delete what the errors point to: the offer in the lobby, `initPurchases()` at launch, and the questions about `purchases.adsRemoved`.
3. In Xcode, delete `Products.storekit`, and set *Product → Scheme → Edit Scheme → Run → Options → StoreKit Configuration* to *None*.
4. Run `pnpm cap:sync`.
