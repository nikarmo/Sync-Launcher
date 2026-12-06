# Keep Sync3AndroidBridge JavaScript interface methods intact
-keepclassmembers class com.sync3.launcher.MainActivity$Sync3AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
