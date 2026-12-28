# Sync 3 Head Unit Launcher — Android APK Project

This directory wraps the Sync 3 web launcher into a native **Android Home Launcher APK** (`com.sync3.launcher`) configured for 7-inch 1024×600 landscape car head units (Android 7.0+ / API 24–35).

## Included Native Launcher Features
- **True Android Home Launcher**: Registered with `HOME` + `DEFAULT` + `singleTask` intent filters so you can set it as your head unit's default launcher on boot.
- **Immersive Fullscreen Landscape**: Hides Android status and navigation bars on pure black background and blocks the Back button from exiting the launcher.
- **Native App Discovery & Launch**: Automatically lists and opens real installed head-unit apps (`PackageManager`) from the Apps drawer.
- **Native Handoffs**: Direct Android `ACTION_DIAL` phone dialer handoff plus native Waze and Google Maps app launch intents.
- **Hardware Controls**: Syncs screen brightness and media volume (`AudioManager`) with the head unit.
- **Background Radio**: Internet radio runs in its own service, so it keeps playing under other apps, reconnects after a lost signal and reacts to steering wheel media keys. If it was playing when the car was switched off, it comes back with the ignition.
- **Dimming in Tunnels**: Works also under Android Auto, Waze and other apps. A small service with a silent notification gives the launcher GPS there while the screen is on; it needs the location and "Modify system settings" permissions.
- **Data from the Car** (QF001 head units with a FORD-RZ CAN box): Climate, open doors, battery voltage and headlights, with small windows on top of other apps and a reminder to turn on the headlights above 20 km/h.
- **Incoming Calls**: Shows the caller with Answer / Decline, also on top of Waze and other apps once you allow it in **Settings → Bluetooth & Wi-Fi** (needs phone permissions; depends on the head unit).
- **Speed Warning**: The speed readout turns red above the limit plus your tolerance, with an optional sound.
- **Android System WebView 111+** is required; older versions get a screen that says so.
- **Updates**: Looks for a newer build on the [download page](https://nikarmo.github.io/Sync-Launcher/) and installs it after you confirm.
- **Error Log**: Crashes are saved on the device; copy or share them, alone or with the full report, in **Settings → CAN/BT Diagnostics**.

## Download
The latest APK built from `main` is always at **https://nikarmo.github.io/Sync-Launcher/** (direct file: `Sync3Launcher.apk`). The page is published by `.github/workflows/deploy-download-page.yml` and needs **Settings → Pages → Source: GitHub Actions** turned on once.

## How to Build the `.apk`

### Option 1: Zero-Setup Cloud Build via GitHub Actions (Recommended)
1. Push this project to a GitHub repository.
2. *(Optional)* In GitHub **Settings → Secrets and variables → Actions**, add `VITE_GOOGLE_MAPS_API_KEY` if you want live Google Maps baked into the APK.
3. Open the **Actions** tab → **Build Sync 3 Launcher APK** → download `Sync3Launcher-debug-apk` (`app-debug.apk`).

### Option 2: Build Locally in Android Studio
The web bundle in `app/src/main/assets` is generated and not stored in git, so step 1 is required.

1. From the project root, bundle the latest web build into Android assets:
   ```bash
   npm install
   npm run sync:android
   ```
2. Open the `android-launcher/` folder in **Android Studio**.
3. Wait for Gradle Sync to complete, then click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. Copy `android-launcher/app/build/outputs/apk/debug/app-debug.apk` to a USB drive and install it on your Android head unit.
5. Press the Home button on your head unit and choose **Sync Launcher → Always**.
