# Releasing HellHorde on Google Play

The Android app in `android/` wraps the same `index.html`, `js/` and `assets/` as the website. It works offline and asks for no permissions.

**Status: the Android project has not been compiled or run yet.** It needs the Android SDK (step 1).

## 1. Build and try it

1. Install Android Studio and open the `android` folder. It downloads Gradle and the SDK, and asks you to accept Google's license.
2. Press Run with a phone connected. Check that the game loads, touch feels right, a run survives closing the app, and nothing sits under the camera notch.

## 2. Create your upload key (once)

Run this in the `android` folder and choose a strong password:

    keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000

Then create `android/keystore.properties`:

    storeFile=upload.jks
    storePassword=...
    keyAlias=upload
    keyPassword=...

Git ignores both files. Back them up somewhere safe, and never share or commit them.

## 3. Build the upload file

In Android Studio's terminal: `gradlew bundleRelease`. The result is `android/app/build/outputs/bundle/release/app-release.aab`.
If `gradlew` is missing, run the `wrapper` task once from Android Studio's Gradle panel.

Raise `versionCode` in `android/app/build.gradle.kts` by 1 for every upload.

## 4. Fill in Play Console

- [ ] Developer account (one-time fee, identity check)
- [ ] Search Play for the name "HellHorde" and check for trademarks. This has not been done.
- [ ] Music: the tracks in `design/music.md` are AI-generated. Check Google's current terms for using them in a published game, and whether Play asks you to declare it
- [ ] Listing text and graphics from `store/`
- [ ] Privacy policy: put your contact email in `privacy.html`, host it publicly, and paste the address
- [ ] Data safety: no data collected, no data shared
- [ ] Content rating questionnaire: fantasy violence (hundreds of small cartoon monsters fall and leave colored stains), no gambling, no user interaction
- [ ] Target audience: 13 and over (including younger children brings extra Families rules)
- [ ] Ads: none

## 5. Test, then publish

Personal developer accounts created after 13 November 2023 must run a closed test with at least 12 testers opted in for 14 days in a row before they can apply for production. Plan for that delay.

New apps must target Android 16 (API 36), which this project does. Google raises this every year, so check before later updates:
https://developer.android.com/google/play/requirements/target-sdk
