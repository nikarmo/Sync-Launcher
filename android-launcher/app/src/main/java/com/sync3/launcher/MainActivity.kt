package com.sync3.launcher

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.media.AudioManager
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.CallLog
import android.provider.ContactsContract
import android.provider.Settings
import android.telephony.TelephonyManager
import android.util.Base64
import android.view.KeyEvent
import android.view.WindowManager
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {

    internal lateinit var webView: WebView
    private var cachedArtTrackKey: String = ""
    private var cachedArtDataUrl: String = ""
    private val appIconCache = HashMap<String, String>()
    private var brightnessObserver: ContentObserver? = null
    @Volatile internal var lastAppBrightnessWriteMs: Long = 0L
    @Volatile internal var useSystemVolumeUi: Boolean = false
        private set

    companion object {
        private const val LAUNCHER_HOST = "appassets.androidplatform.net"
        private const val LAUNCHER_URL = "https://$LAUNCHER_HOST/index.html"
        private const val PERMISSIONS_REQUEST_CODE = 1001
        private const val PREFS_NAME = "sync3_launcher_prefs"
        private const val KEY_USE_SYSTEM_VOLUME_UI = "use_system_volume_ui"
    }

    internal fun updateUseSystemVolumeUi(useSystem: Boolean) {
        useSystemVolumeUi = useSystem
        try {
            getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(KEY_USE_SYSTEM_VOLUME_UI, useSystem)
                .apply()
        } catch (e: Exception) {
            // Ignore preference write issues
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        useSystemVolumeUi = try {
            getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getBoolean(KEY_USE_SYSTEM_VOLUME_UI, false)
        } catch (e: Exception) {
            false
        }

        enableFullscreenImmersiveMode()
        requestStartupPermissionsIfNeeded()

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain(LAUNCHER_HOST)
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            setBackgroundColor(Color.BLACK)
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                setGeolocationEnabled(true)
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = false
                allowContentAccess = false
                cacheMode = WebSettings.LOAD_DEFAULT
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            }

            addJavascriptInterface(Sync3AndroidBridge(this@MainActivity), "Sync3Android")

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView?,
                    request: WebResourceRequest?
                ): WebResourceResponse? {
                    val uri = request?.url ?: return null
                    return assetLoader.shouldInterceptRequest(uri)
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val uri = request?.url ?: return false
                    val scheme = uri.scheme?.lowercase() ?: ""
                    val host = uri.host?.lowercase() ?: ""

                    // Keep local launcher assets inside WebView
                    if (host == LAUNCHER_HOST) {
                        return false
                    }

                    // Hand off tel:, waze://, geo:, Waze universal links, Google Maps links, and external URLs to native Android
                    if (scheme == "tel") {
                        placeCallOrDial(uri.toString())
                        return true
                    }
                    if (
                        scheme == "waze" ||
                        scheme == "yanosik" ||
                        scheme == "geo" ||
                        host.contains("waze.com") ||
                        host.contains("yanosik.pl") ||
                        (host.contains("google.com") && uri.path?.startsWith("/maps") == true) ||
                        scheme == "http" ||
                        scheme == "https"
                    ) {
                        openExternalUri(uri)
                        return true
                    }
                    return false
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onGeolocationPermissionsShowPrompt(
                    origin: String?,
                    callback: GeolocationPermissions.Callback?
                ) {
                    val allowed = origin?.contains(LAUNCHER_HOST) == true
                    callback?.invoke(origin, allowed, false)
                }
            }
        }

        setContentView(webView)
        webView.loadUrl(LAUNCHER_URL)

        registerSystemBrightnessObserver()

        // Prevent the Back key from exiting the Home Launcher
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // Intentionally keep driver on the Sync 3 Home Launcher
            }
        })
    }

    override fun onDestroy() {
        unregisterSystemBrightnessObserver()
        super.onDestroy()
    }

    override fun onResume() {
        super.onResume()
        enableFullscreenImmersiveMode()
        notifyWebPhoneDataUpdated()
        notifyWebBrightnessChanged(readSystemBrightnessPercent(), canWriteSystemSettings())
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            enableFullscreenImmersiveMode()
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == PERMISSIONS_REQUEST_CODE) {
            notifyWebPhoneDataUpdated()
        }
    }

    internal fun notifyWebPhoneDataUpdated() {
        if (!::webView.isInitialized) return
        runOnUiThread {
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-phone-updated'));",
                    null
                )
            } catch (e: Exception) {
                // Ignore if WebView is not ready
            }
        }
    }

    internal fun readSystemVolumeState(): Pair<Int, Boolean> {
        return try {
            val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                ?: return Pair(14, false)
            val maxVol = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
            val curVol = audio.getStreamVolume(AudioManager.STREAM_MUSIC).coerceIn(0, maxVol)
            val muted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                audio.isStreamMute(AudioManager.STREAM_MUSIC) || curVol == 0
            } else {
                curVol == 0
            }
            val level30 = Math.round((curVol.toFloat() / maxVol.toFloat()) * 30f).coerceIn(0, 30)
            Pair(level30, muted)
        } catch (e: Exception) {
            Pair(14, false)
        }
    }

    internal fun notifyWebVolumeChanged(level: Int, muted: Boolean, showOverlay: Boolean = true) {
        if (!::webView.isInitialized) return
        runOnUiThread {
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-volume', { detail: { level: $level, muted: $muted, showOverlay: $showOverlay } }));",
                    null
                )
            } catch (e: Exception) {
                // Ignore if WebView is not ready
            }
        }
    }

    internal fun notifyWebMediaKey(action: String) {
        if (!::webView.isInitialized) return
        runOnUiThread {
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-media-key', { detail: { action: '$action' } }));",
                    null
                )
            } catch (e: Exception) {
                // Ignore if WebView is not ready
            }
        }
    }

    internal fun canWriteSystemSettings(): Boolean {
        return try {
            Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.System.canWrite(this)
        } catch (e: Exception) {
            false
        }
    }

    internal fun readSystemBrightnessPercent(): Int {
        return try {
            val raw = Settings.System.getInt(contentResolver, Settings.System.SCREEN_BRIGHTNESS, 204)
            Math.round((raw.coerceIn(0, 255) / 255f) * 100f).coerceIn(0, 100)
        } catch (e: Exception) {
            80
        }
    }

    internal fun notifyWebBrightnessChanged(percent: Int, canWrite: Boolean) {
        if (!::webView.isInitialized) return
        runOnUiThread {
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-brightness', { detail: { percent: $percent, canWriteSettings: $canWrite } }));",
                    null
                )
            } catch (e: Exception) {
                // Ignore if WebView is not ready
            }
        }
    }

    private fun registerSystemBrightnessObserver() {
        try {
            val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
                override fun onChange(selfChange: Boolean) {
                    super.onChange(selfChange)
                    if (System.currentTimeMillis() - lastAppBrightnessWriteMs < 600L) {
                        return
                    }
                    notifyWebBrightnessChanged(readSystemBrightnessPercent(), canWriteSystemSettings())
                }
            }
            contentResolver.registerContentObserver(
                Settings.System.getUriFor(Settings.System.SCREEN_BRIGHTNESS),
                false,
                observer
            )
            brightnessObserver = observer
        } catch (e: Exception) {
            // Ignore on restricted ROMs
        }
    }

    private fun unregisterSystemBrightnessObserver() {
        try {
            brightnessObserver?.let { contentResolver.unregisterContentObserver(it) }
            brightnessObserver = null
        } catch (e: Exception) {
            // Ignore
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN) {
            when (event.keyCode) {
                KeyEvent.KEYCODE_VOLUME_UP -> {
                    if (useSystemVolumeUi) {
                        Handler(Looper.getMainLooper()).postDelayed({
                            val (lvl, muted) = readSystemVolumeState()
                            notifyWebVolumeChanged(lvl, muted, showOverlay = false)
                        }, 60L)
                        return super.dispatchKeyEvent(event)
                    }
                    val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    audio?.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, 0)
                    val (lvl, muted) = readSystemVolumeState()
                    notifyWebVolumeChanged(lvl, muted, showOverlay = true)
                    return true
                }
                KeyEvent.KEYCODE_VOLUME_DOWN -> {
                    if (useSystemVolumeUi) {
                        Handler(Looper.getMainLooper()).postDelayed({
                            val (lvl, muted) = readSystemVolumeState()
                            notifyWebVolumeChanged(lvl, muted, showOverlay = false)
                        }, 60L)
                        return super.dispatchKeyEvent(event)
                    }
                    val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    audio?.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, 0)
                    val (lvl, muted) = readSystemVolumeState()
                    notifyWebVolumeChanged(lvl, muted, showOverlay = true)
                    return true
                }
                KeyEvent.KEYCODE_VOLUME_MUTE -> {
                    if (useSystemVolumeUi) {
                        Handler(Looper.getMainLooper()).postDelayed({
                            val (lvl, muted) = readSystemVolumeState()
                            notifyWebVolumeChanged(lvl, muted, showOverlay = false)
                        }, 60L)
                        return super.dispatchKeyEvent(event)
                    }
                    val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        audio?.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_TOGGLE_MUTE, 0)
                    }
                    val (lvl, muted) = readSystemVolumeState()
                    notifyWebVolumeChanged(lvl, muted, showOverlay = true)
                    return true
                }
                KeyEvent.KEYCODE_MEDIA_NEXT -> {
                    notifyWebMediaKey("next")
                    return true
                }
                KeyEvent.KEYCODE_MEDIA_PREVIOUS -> {
                    notifyWebMediaKey("previous")
                    return true
                }
                KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> {
                    notifyWebMediaKey("toggle")
                    return true
                }
            }
        }
        return super.dispatchKeyEvent(event)
    }

    private fun enableFullscreenImmersiveMode() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    private fun requiredRuntimePermissions(): List<String> {
        val perms = mutableListOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION,
            Manifest.permission.READ_CONTACTS,
            Manifest.permission.READ_CALL_LOG,
            Manifest.permission.CALL_PHONE,
            Manifest.permission.READ_PHONE_STATE
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            perms.add(Manifest.permission.BLUETOOTH_CONNECT)
        }
        return perms
    }

    private fun requestStartupPermissionsIfNeeded() {
        val missing = requiredRuntimePermissions().filter { perm ->
            ContextCompat.checkSelfPermission(this, perm) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isNotEmpty()) {
            ActivityCompat.requestPermissions(
                this,
                missing.toTypedArray(),
                PERMISSIONS_REQUEST_CODE
            )
        }
    }

    internal fun requestPhonePermissionsNow() {
        val phonePerms = mutableListOf(
            Manifest.permission.READ_CONTACTS,
            Manifest.permission.READ_CALL_LOG,
            Manifest.permission.CALL_PHONE,
            Manifest.permission.READ_PHONE_STATE
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            phonePerms.add(Manifest.permission.BLUETOOTH_CONNECT)
        }
        val missing = phonePerms.filter { perm ->
            ContextCompat.checkSelfPermission(this, perm) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isNotEmpty()) {
            runOnUiThread {
                ActivityCompat.requestPermissions(
                    this,
                    missing.toTypedArray(),
                    PERMISSIONS_REQUEST_CODE
                )
            }
        } else {
            notifyWebPhoneDataUpdated()
        }
    }

    internal fun hasPermission(permission: String): Boolean {
        return ContextCompat.checkSelfPermission(this, permission) ==
            PackageManager.PERMISSION_GRANTED
    }

    internal fun hasBluetoothConnectPermission(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            hasPermission(Manifest.permission.BLUETOOTH_CONNECT)
        } else {
            true
        }
    }

    internal fun hasMediaListenerAccess(): Boolean {
        return try {
            val enabled = Settings.Secure.getString(
                contentResolver,
                "enabled_notification_listeners"
            ) ?: ""
            enabled.contains(packageName)
        } catch (e: Exception) {
            false
        }
    }

    internal fun openNotificationListenerSettingsScreen(): Boolean {
        return try {
            val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
            true
        } catch (e: Exception) {
            false
        }
    }

    @SuppressLint("MissingPermission")
    internal fun placeCallOrDial(telUri: String): Boolean {
        if (hasPermission(Manifest.permission.CALL_PHONE) && telUri.length > 4) {
            try {
                val callIntent = Intent(Intent.ACTION_CALL, Uri.parse(telUri)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(callIntent)
                return true
            } catch (e: Exception) {
                // Fall back to ACTION_DIAL below
            }
        }
        return openDialIntent(telUri)
    }

    internal fun openDialIntent(telUri: String): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_DIAL, Uri.parse(telUri)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
            true
        } catch (e: Exception) {
            false
        }
    }

    internal fun openExternalUri(uri: Uri): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
            true
        } catch (e: Exception) {
            false
        }
    }

    internal fun openBluetoothSettingsScreen(): Boolean {
        return try {
            val intent = Intent(Settings.ACTION_BLUETOOTH_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
            true
        } catch (e: Exception) {
            false
        }
    }

    internal fun openNativeHeadUnitPhone(): Boolean {
        val knownHeadUnitBtPackages = listOf(
            "com.syu.bt",
            "com.tw.bt",
            "com.microntek.bluetooth",
            "com.goodocom.gocsdk",
            "com.nwd.bt",
            "com.car.bt",
            "com.ts.bt",
            "com.google.android.dialer",
            "com.android.dialer"
        )
        for (pkg in knownHeadUnitBtPackages) {
            try {
                val launch = packageManager.getLaunchIntentForPackage(pkg)
                if (launch != null) {
                    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(launch)
                    return true
                }
            } catch (e: Exception) {
                // Try next package
            }
        }
        return openDialIntent("tel:")
    }

    internal fun getPrimaryMediaController(): MediaController? {
        if (!hasMediaListenerAccess()) return null
        return try {
            val manager =
                getSystemService(Context.MEDIA_SESSION_SERVICE) as? MediaSessionManager
                    ?: return null
            val component = ComponentName(this, Sync3MediaListenerService::class.java)
            val controllers = manager.getActiveSessions(component)
            if (controllers.isEmpty()) return null
            controllers.firstOrNull { ctrl ->
                ctrl.playbackState?.state == PlaybackState.STATE_PLAYING
            } ?: controllers.firstOrNull { ctrl ->
                ctrl.metadata != null
            } ?: controllers.firstOrNull()
        } catch (e: Exception) {
            null
        }
    }

    internal fun resolveAppLabel(pkg: String): String {
        return try {
            val appInfo = packageManager.getApplicationInfo(pkg, 0)
            packageManager.getApplicationLabel(appInfo).toString().trim()
        } catch (e: Exception) {
            pkg
        }
    }

    internal fun encodeArtworkCached(trackKey: String, bitmap: Bitmap?): String {
        if (bitmap == null) {
            if (cachedArtTrackKey != trackKey) {
                cachedArtTrackKey = trackKey
                cachedArtDataUrl = ""
            }
            return ""
        }
        if (cachedArtTrackKey == trackKey && cachedArtDataUrl.isNotEmpty()) {
            return cachedArtDataUrl
        }
        return try {
            val maxDim = 384
            val width = bitmap.width.coerceAtLeast(1)
            val height = bitmap.height.coerceAtLeast(1)
            val scale = minOf(maxDim.toFloat() / width.toFloat(), maxDim.toFloat() / height.toFloat(), 1f)
            val scaledW = (width * scale).toInt().coerceAtLeast(1)
            val scaledH = (height * scale).toInt().coerceAtLeast(1)
            val scaled = Bitmap.createScaledBitmap(bitmap, scaledW, scaledH, true)
            val out = ByteArrayOutputStream()
            scaled.compress(Bitmap.CompressFormat.JPEG, 84, out)
            if (scaled != bitmap) {
                scaled.recycle()
            }
            val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
            val dataUrl = "data:image/jpeg;base64,$b64"
            cachedArtTrackKey = trackKey
            cachedArtDataUrl = dataUrl
            dataUrl
        } catch (e: Exception) {
            ""
        }
    }

    internal fun encodeAppIconCached(pkg: String): String {
        if (pkg.isBlank()) return ""
        synchronized(appIconCache) {
            appIconCache[pkg]?.let { return it }
        }
        return try {
            val drawable: Drawable = packageManager.getApplicationIcon(pkg)
            val size = 72
            val bmp = if (drawable is BitmapDrawable && drawable.bitmap != null) {
                Bitmap.createScaledBitmap(drawable.bitmap, size, size, true)
            } else {
                val created = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
                val canvas = Canvas(created)
                drawable.setBounds(0, 0, canvas.width, canvas.height)
                drawable.draw(canvas)
                created
            }
            val out = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.PNG, 90, out)
            if (!(drawable is BitmapDrawable && drawable.bitmap == bmp)) {
                bmp.recycle()
            }
            val dataUrl = "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
            synchronized(appIconCache) {
                appIconCache[pkg] = dataUrl
            }
            dataUrl
        } catch (e: Exception) {
            synchronized(appIconCache) {
                appIconCache[pkg] = ""
            }
            ""
        }
    }

    internal fun dispatchFallbackMediaKey(keyCode: Int): Boolean {
        return try {
            val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return false
            audio.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, keyCode))
            audio.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, keyCode))
            true
        } catch (e: Exception) {
            false
        }
    }

    @SuppressLint("MissingPermission")
    internal fun isDeviceConnectedCompat(device: BluetoothDevice, adapter: BluetoothAdapter): Boolean {
        try {
            val method = device.javaClass.getMethod("isConnected")
            val result = method.invoke(device)
            if (result is Boolean) {
                return result
            }
        } catch (e: Exception) {
            // Fall back to adapter profile connection state below
        }
        return try {
            val hfp = adapter.getProfileConnectionState(BluetoothProfile.HEADSET)
            val a2dp = adapter.getProfileConnectionState(BluetoothProfile.A2DP)
            hfp == BluetoothProfile.STATE_CONNECTED || a2dp == BluetoothProfile.STATE_CONNECTED
        } catch (e: Exception) {
            false
        }
    }

    internal fun getDeviceBatteryCompat(device: BluetoothDevice): Int {
        return try {
            val method = device.javaClass.getMethod("getBatteryLevel")
            val level = method.invoke(device) as? Int ?: -1
            if (level in 0..100) level else -1
        } catch (e: Exception) {
            -1
        }
    }

    internal fun formatCallTimestamp(epochMs: Long): String {
        if (epochMs <= 0L) return ""
        val nowCal = Calendar.getInstance()
        val callCal = Calendar.getInstance().apply { timeInMillis = epochMs }
        val sameYear = nowCal.get(Calendar.YEAR) == callCal.get(Calendar.YEAR)
        val dayDiff = nowCal.get(Calendar.DAY_OF_YEAR) - callCal.get(Calendar.DAY_OF_YEAR)
        return when {
            sameYear && dayDiff == 0 ->
                SimpleDateFormat("h:mm a", Locale.getDefault()).format(Date(epochMs))
            sameYear && dayDiff == 1 -> "Yesterday"
            sameYear && dayDiff in 2..6 ->
                SimpleDateFormat("EEE", Locale.getDefault()).format(Date(epochMs))
            else ->
                SimpleDateFormat("MMM d", Locale.getDefault()).format(Date(epochMs))
        }
    }

    private class Sync3AndroidBridge(private val activity: MainActivity) {

        @JavascriptInterface
        fun isAndroidLauncher(): Boolean = true

        @JavascriptInterface
        fun launchPackage(packageName: String): Boolean {
            if (packageName.isBlank()) return false
            return try {
                val intent = activity.packageManager.getLaunchIntentForPackage(packageName)
                if (intent != null) {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    activity.startActivity(intent)
                    true
                } else {
                    false
                }
            } catch (e: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun openUrl(url: String): Boolean {
            if (url.isBlank()) return false
            return activity.openExternalUri(Uri.parse(url))
        }

        @JavascriptInterface
        fun dialNumber(phone: String): Boolean {
            val sanitized = phone.replace(Regex("[^0-9+*#]"), "")
            if (sanitized.isBlank()) return false
            return activity.placeCallOrDial("tel:$sanitized")
        }

        @JavascriptInterface
        fun openBluetoothSettings(): Boolean = activity.openBluetoothSettingsScreen()

        @JavascriptInterface
        fun openNativePhoneApp(): Boolean = activity.openNativeHeadUnitPhone()

        @JavascriptInterface
        fun openMediaAccessSettings(): Boolean = activity.openNotificationListenerSettingsScreen()

        @JavascriptInterface
        fun requestPhonePermissions() {
            activity.requestPhonePermissionsNow()
        }

        @JavascriptInterface
        fun getPhonePermissionsJson(): String {
            return JSONObject().apply {
                put("contacts", activity.hasPermission(Manifest.permission.READ_CONTACTS))
                put("callLog", activity.hasPermission(Manifest.permission.READ_CALL_LOG))
                put("bluetooth", activity.hasBluetoothConnectPermission())
                put("callPhone", activity.hasPermission(Manifest.permission.CALL_PHONE))
                put("phoneState", activity.hasPermission(Manifest.permission.READ_PHONE_STATE))
                put("mediaListener", activity.hasMediaListenerAccess())
            }.toString()
        }

        @SuppressLint("MissingPermission")
        @JavascriptInterface
        fun getBluetoothDevicesJson(): String {
            if (!activity.hasBluetoothConnectPermission()) return "[]"
            return try {
                val manager =
                    activity.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
                val adapter = manager?.adapter ?: return "[]"
                val bonded = adapter.bondedDevices ?: return "[]"
                val arr = JSONArray()

                for (dev in bonded) {
                    val name = dev.name?.trim().orEmpty()
                    val addr = dev.address ?: continue
                    val connected = activity.isDeviceConnectedCompat(dev, adapter)
                    val battery = activity.getDeviceBatteryCompat(dev)
                    arr.put(
                        JSONObject().apply {
                            put("id", "bt-$addr")
                            put("name", if (name.isNotEmpty()) name else addr)
                            put("battery", battery)
                            put("signal", if (connected) 4 else 0)
                            put("connected", connected)
                            put("audioProfile", true)
                            put("phoneProfile", true)
                        }
                    )
                }
                arr.toString()
            } catch (e: Exception) {
                "[]"
            }
        }

        @SuppressLint("MissingPermission")
        @Suppress("DEPRECATION")
        @JavascriptInterface
        fun getWifiStatusJson(): String {
            return try {
                val cm =
                    activity.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                val activeNet = cm?.activeNetwork
                val caps = if (activeNet != null) cm.getNetworkCapabilities(activeNet) else null
                val isWifiConnected =
                    caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true

                if (!isWifiConnected) {
                    return JSONObject().apply {
                        put("connected", false)
                        put("level", 0)
                        put("ssid", "")
                    }.toString()
                }

                val wifiManager =
                    activity.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
                val info = wifiManager?.connectionInfo
                val rssi = info?.rssi ?: -127
                val level = if (rssi <= -120) {
                    1
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && wifiManager != null) {
                    val maxLevel = wifiManager.maxSignalLevel.coerceAtLeast(1)
                    val raw = wifiManager.calculateSignalLevel(rssi).coerceIn(0, maxLevel)
                    ((raw.toFloat() / maxLevel.toFloat()) * 4f).toInt().coerceIn(1, 4)
                } else {
                    WifiManager.calculateSignalLevel(rssi, 5).coerceIn(1, 4)
                }

                val rawSsid = info?.ssid?.trim().orEmpty().removeSurrounding("\"")
                val cleanSsid =
                    if (rawSsid.isEmpty() || rawSsid.equals("<unknown ssid>", ignoreCase = true)) {
                        "Wi-Fi"
                    } else {
                        rawSsid
                    }

                JSONObject().apply {
                    put("connected", true)
                    put("level", level)
                    put("ssid", cleanSsid)
                }.toString()
            } catch (e: Exception) {
                JSONObject().apply {
                    put("connected", false)
                    put("level", 0)
                    put("ssid", "")
                }.toString()
            }
        }

        @SuppressLint("MissingPermission")
        @JavascriptInterface
        fun getCellularStatusJson(): String {
            return try {
                val tm =
                    activity.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager
                        ?: return JSONObject().apply {
                            put("hasSim", false)
                            put("level", 0)
                            put("carrier", "")
                            put("networkType", "")
                        }.toString()

                val hasSim = tm.simState == TelephonyManager.SIM_STATE_READY
                if (!hasSim) {
                    return JSONObject().apply {
                        put("hasSim", false)
                        put("level", 0)
                        put("carrier", "")
                        put("networkType", "")
                    }.toString()
                }

                val carrier = tm.networkOperatorName?.trim().orEmpty()
                val level = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    (tm.signalStrength?.level ?: 0).coerceIn(0, 4)
                } else {
                    3
                }

                val netTypeLabel = if (activity.hasPermission(Manifest.permission.READ_PHONE_STATE)) {
                    val dataType = tm.dataNetworkType
                    when (dataType) {
                        20 -> "5G" // TelephonyManager.NETWORK_TYPE_NR
                        TelephonyManager.NETWORK_TYPE_LTE -> "4G"
                        TelephonyManager.NETWORK_TYPE_HSPAP,
                        TelephonyManager.NETWORK_TYPE_HSPA,
                        TelephonyManager.NETWORK_TYPE_HSDPA,
                        TelephonyManager.NETWORK_TYPE_HSUPA,
                        TelephonyManager.NETWORK_TYPE_UMTS,
                        TelephonyManager.NETWORK_TYPE_EVDO_0,
                        TelephonyManager.NETWORK_TYPE_EVDO_A,
                        TelephonyManager.NETWORK_TYPE_EVDO_B -> "3G"
                        TelephonyManager.NETWORK_TYPE_EDGE,
                        TelephonyManager.NETWORK_TYPE_GPRS -> "2G"
                        else -> ""
                    }
                } else {
                    ""
                }

                JSONObject().apply {
                    put("hasSim", true)
                    put("level", level)
                    put("carrier", carrier)
                    put("networkType", netTypeLabel)
                }.toString()
            } catch (e: Exception) {
                JSONObject().apply {
                    put("hasSim", false)
                    put("level", 0)
                    put("carrier", "")
                    put("networkType", "")
                }.toString()
            }
        }

        @JavascriptInterface
        fun getActiveMediaJson(): String {
            val hasAccess = activity.hasMediaListenerAccess()
            if (!hasAccess) {
                return JSONObject().apply {
                    put("hasPermission", false)
                    put("active", false)
                }.toString()
            }

            return try {
                val controller = activity.getPrimaryMediaController()
                if (controller == null) {
                    return JSONObject().apply {
                        put("hasPermission", true)
                        put("active", false)
                    }.toString()
                }

                val meta = controller.metadata
                val state = controller.playbackState
                val pkg = controller.packageName ?: ""
                val title = meta?.getString(MediaMetadata.METADATA_KEY_TITLE)?.trim().orEmpty()
                val artist = (
                    meta?.getString(MediaMetadata.METADATA_KEY_ARTIST)
                        ?: meta?.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST)
                        ?: ""
                    ).trim()
                val album = meta?.getString(MediaMetadata.METADATA_KEY_ALBUM)?.trim().orEmpty()
                val durationMs = meta?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0L
                val posMs = state?.position ?: 0L
                val isPlaying = state?.state == PlaybackState.STATE_PLAYING

                if (title.isEmpty() && artist.isEmpty()) {
                    return JSONObject().apply {
                        put("hasPermission", true)
                        put("active", false)
                    }.toString()
                }

                val artBitmap = meta?.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART)
                    ?: meta?.getBitmap(MediaMetadata.METADATA_KEY_ART)
                val trackKey = "$pkg|$title|$artist|$album"
                val artworkUrl = activity.encodeArtworkCached(trackKey, artBitmap)

                JSONObject().apply {
                    put("hasPermission", true)
                    put("active", true)
                    put("packageName", pkg)
                    put("appName", activity.resolveAppLabel(pkg))
                    put("title", title.ifEmpty { "Playing Audio" })
                    put("artist", artist.ifEmpty { activity.resolveAppLabel(pkg) })
                    put("album", album)
                    put("isPlaying", isPlaying)
                    put("durationSec", (durationMs / 1000L).coerceAtLeast(0L))
                    put("positionSec", (posMs / 1000L).coerceAtLeast(0L))
                    put("artworkDataUrl", artworkUrl)
                }.toString()
            } catch (e: Exception) {
                JSONObject().apply {
                    put("hasPermission", hasAccess)
                    put("active", false)
                }.toString()
            }
        }

        @JavascriptInterface
        fun sendMediaAction(action: String): Boolean {
            return try {
                val controller = activity.getPrimaryMediaController()
                if (controller != null) {
                    val controls = controller.transportControls
                    val playing = controller.playbackState?.state == PlaybackState.STATE_PLAYING
                    when (action) {
                        "toggle" -> if (playing) controls.pause() else controls.play()
                        "play" -> controls.play()
                        "pause" -> controls.pause()
                        "next" -> controls.skipToNext()
                        "previous" -> controls.skipToPrevious()
                        else -> return false
                    }
                    true
                } else {
                    when (action) {
                        "toggle" -> activity.dispatchFallbackMediaKey(KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE)
                        "play" -> activity.dispatchFallbackMediaKey(KeyEvent.KEYCODE_MEDIA_PLAY)
                        "pause" -> activity.dispatchFallbackMediaKey(KeyEvent.KEYCODE_MEDIA_PAUSE)
                        "next" -> activity.dispatchFallbackMediaKey(KeyEvent.KEYCODE_MEDIA_NEXT)
                        "previous" -> activity.dispatchFallbackMediaKey(KeyEvent.KEYCODE_MEDIA_PREVIOUS)
                        else -> false
                    }
                }
            } catch (e: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun seekMediaTo(seconds: Long): Boolean {
            return try {
                val controller = activity.getPrimaryMediaController() ?: return false
                controller.transportControls.seekTo(seconds.coerceAtLeast(0L) * 1000L)
                true
            } catch (e: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun getContactsJson(): String {
            if (!activity.hasPermission(Manifest.permission.READ_CONTACTS)) return "[]"
            return try {
                val projection = arrayOf(
                    ContactsContract.CommonDataKinds.Phone._ID,
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                    ContactsContract.CommonDataKinds.Phone.NUMBER,
                    ContactsContract.CommonDataKinds.Phone.TYPE,
                    ContactsContract.CommonDataKinds.Phone.LABEL,
                    ContactsContract.CommonDataKinds.Phone.STARRED
                )
                val sortOrder =
                    "${ContactsContract.CommonDataKinds.Phone.STARRED} DESC, ${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} ASC"
                val cursor = activity.contentResolver.query(
                    ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    projection,
                    null,
                    null,
                    sortOrder
                ) ?: return "[]"

                val arr = JSONArray()
                val seen = HashSet<String>()
                cursor.use { c ->
                    val idIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone._ID)
                    val nameIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME)
                    val numIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER)
                    val typeIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.TYPE)
                    val labelIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.LABEL)
                    val starIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.STARRED)

                    while (c.moveToNext() && arr.length() < 250) {
                        val rawNumber = if (numIdx >= 0) c.getString(numIdx)?.trim().orEmpty() else ""
                        if (rawNumber.isEmpty()) continue
                        val name = if (nameIdx >= 0) c.getString(nameIdx)?.trim().orEmpty() else ""
                        val normalizedKey = "${name.lowercase()}|${rawNumber.replace(Regex("\\D"), "")}"
                        if (!seen.add(normalizedKey)) continue

                        val id = if (idIdx >= 0) c.getString(idIdx) ?: normalizedKey else normalizedKey
                        val type = if (typeIdx >= 0) c.getInt(typeIdx) else ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE
                        val customLabel = if (labelIdx >= 0) c.getString(labelIdx) else null
                        val typeLabel = ContactsContract.CommonDataKinds.Phone.getTypeLabel(
                            activity.resources,
                            type,
                            customLabel
                        ).toString()
                        val starred = if (starIdx >= 0) c.getInt(starIdx) == 1 else false

                        arr.put(
                            JSONObject().apply {
                                put("id", "contact-$id")
                                put("name", if (name.isNotEmpty()) name else rawNumber)
                                put("phone", rawNumber)
                                put("label", typeLabel.ifBlank { "Mobile" })
                                put("favorite", starred)
                            }
                        )
                    }
                }
                arr.toString()
            } catch (e: Exception) {
                "[]"
            }
        }

        @SuppressLint("MissingPermission")
        @JavascriptInterface
        fun getCallLogJson(): String {
            if (!activity.hasPermission(Manifest.permission.READ_CALL_LOG)) return "[]"
            return try {
                val projection = arrayOf(
                    CallLog.Calls._ID,
                    CallLog.Calls.CACHED_NAME,
                    CallLog.Calls.NUMBER,
                    CallLog.Calls.TYPE,
                    CallLog.Calls.DATE
                )
                val cursor = activity.contentResolver.query(
                    CallLog.Calls.CONTENT_URI,
                    projection,
                    null,
                    null,
                    "${CallLog.Calls.DATE} DESC"
                ) ?: return "[]"

                val arr = JSONArray()
                cursor.use { c ->
                    val idIdx = c.getColumnIndex(CallLog.Calls._ID)
                    val nameIdx = c.getColumnIndex(CallLog.Calls.CACHED_NAME)
                    val numIdx = c.getColumnIndex(CallLog.Calls.NUMBER)
                    val typeIdx = c.getColumnIndex(CallLog.Calls.TYPE)
                    val dateIdx = c.getColumnIndex(CallLog.Calls.DATE)

                    while (c.moveToNext() && arr.length() < 40) {
                        val number = if (numIdx >= 0) c.getString(numIdx)?.trim().orEmpty() else ""
                        if (number.isEmpty()) continue
                        val cachedName = if (nameIdx >= 0) c.getString(nameIdx)?.trim().orEmpty() else ""
                        val id = if (idIdx >= 0) c.getString(idIdx) ?: "${arr.length()}" else "${arr.length()}"
                        val rawType = if (typeIdx >= 0) c.getInt(typeIdx) else CallLog.Calls.OUTGOING_TYPE
                        val dateMs = if (dateIdx >= 0) c.getLong(dateIdx) else 0L

                        val callType = when (rawType) {
                            CallLog.Calls.INCOMING_TYPE -> "incoming"
                            CallLog.Calls.OUTGOING_TYPE -> "outgoing"
                            else -> "missed"
                        }

                        arr.put(
                            JSONObject().apply {
                                put("id", "log-$id")
                                put("name", if (cachedName.isNotEmpty()) cachedName else number)
                                put("phone", number)
                                put("type", callType)
                                put("timeLabel", activity.formatCallTimestamp(dateMs))
                            }
                        )
                    }
                }
                arr.toString()
            } catch (e: Exception) {
                "[]"
            }
        }

        @JavascriptInterface
        fun getInstalledAppsJson(): String {
            return try {
                val pm = activity.packageManager
                val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
                    addCategory(Intent.CATEGORY_LAUNCHER)
                }
                val resolveInfos = pm.queryIntentActivities(mainIntent, 0)
                val seen = HashSet<String>()
                val arr = JSONArray()

                for (info in resolveInfos) {
                    val pkg = info.activityInfo?.packageName ?: continue
                    if (pkg == activity.packageName || !seen.add(pkg)) continue
                    val label = info.loadLabel(pm).toString().trim()
                    if (label.isEmpty()) continue
                    arr.put(
                        JSONObject().apply {
                            put("name", label)
                            put("packageName", pkg)
                        }
                    )
                }
                arr.toString()
            } catch (e: Exception) {
                "[]"
            }
        }

        @JavascriptInterface
        fun getSystemBrightnessJson(): String {
            return JSONObject().apply {
                put("percent", activity.readSystemBrightnessPercent())
                put("canWriteSettings", activity.canWriteSystemSettings())
            }.toString()
        }

        @JavascriptInterface
        fun openWriteSettingsPermission(): Boolean {
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    val intent = Intent(
                        Settings.ACTION_MANAGE_WRITE_SETTINGS,
                        Uri.parse("package:${activity.packageName}")
                    ).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    activity.startActivity(intent)
                    true
                } else {
                    true
                }
            } catch (e: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun setScreenBrightness(percent: Int) {
            setScreenBrightnessWithOverride(percent, true)
        }

        @JavascriptInterface
        fun setScreenBrightnessWithOverride(percent: Int, overrideWindow: Boolean) {
            val clampedPct = percent.coerceIn(0, 100)
            // Keep window floor at 0.01f (1%) when overriding so 0% enters minimum safe LCD night backlight without turning the panel off.
            // In system mode (overrideWindow == false), clear the per-window override so Android system / headlights remain in control.
            val windowVal = if (overrideWindow) {
                if (clampedPct <= 0) 0.01f else clampedPct / 100f
            } else {
                WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
            }
            activity.runOnUiThread {
                val params = activity.window.attributes
                params.screenBrightness = windowVal
                activity.window.attributes = params
            }
            if (activity.canWriteSystemSettings()) {
                try {
                    activity.lastAppBrightnessWriteMs = System.currentTimeMillis()
                    Settings.System.putInt(
                        activity.contentResolver,
                        Settings.System.SCREEN_BRIGHTNESS_MODE,
                        Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL
                    )
                    val sysVal = Math.round((clampedPct / 100f) * 255f).coerceIn(0, 255)
                    Settings.System.putInt(
                        activity.contentResolver,
                        Settings.System.SCREEN_BRIGHTNESS,
                        sysVal
                    )
                } catch (e: Exception) {
                    // Window-level brightness already applied above
                }
            }
        }

        @JavascriptInterface
        fun clearWindowBrightnessOverride() {
            activity.runOnUiThread {
                val params = activity.window.attributes
                params.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
                activity.window.attributes = params
            }
        }

        @JavascriptInterface
        fun getAppIconDataUrl(packageName: String): String {
            return activity.encodeAppIconCached(packageName)
        }

        @JavascriptInterface
        fun getSystemVolumeJson(): String {
            val (level, muted) = activity.readSystemVolumeState()
            return JSONObject().apply {
                put("level", level)
                put("muted", muted)
            }.toString()
        }

        @JavascriptInterface
        fun setSystemVolume(level0To30: Int) {
            try {
                val audio = activity.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    ?: return
                val maxVol = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
                val target = Math.round((level0To30.coerceIn(0, 30) / 30f) * maxVol).coerceIn(0, maxVol)
                val flags = if (activity.useSystemVolumeUi) AudioManager.FLAG_SHOW_UI else 0
                audio.setStreamVolume(AudioManager.STREAM_MUSIC, target, flags)
            } catch (e: Exception) {
                // Ignore if device restricts volume
            }
        }

        @JavascriptInterface
        fun toggleSystemMute(): Boolean {
            return try {
                val audio = activity.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    ?: return false
                val flags = if (activity.useSystemVolumeUi) AudioManager.FLAG_SHOW_UI else 0
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_TOGGLE_MUTE, flags)
                }
                activity.readSystemVolumeState().second
            } catch (e: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun adjustSystemVolume(delta: Int) {
            if (delta == 0) return
            try {
                val audio = activity.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    ?: return
                val direction =
                    if (delta > 0) AudioManager.ADJUST_RAISE else AudioManager.ADJUST_LOWER
                val flags = if (activity.useSystemVolumeUi) AudioManager.FLAG_SHOW_UI else 0
                audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, direction, flags)
            } catch (e: Exception) {
                // Ignore if device restricts stream volume adjustment
            }
        }

        @JavascriptInterface
        fun setVolumeUiMode(mode: String) {
            activity.updateUseSystemVolumeUi(mode == "system")
        }

        @JavascriptInterface
        fun showSystemVolumeBar() {
            try {
                val audio = activity.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    ?: return
                audio.adjustStreamVolume(
                    AudioManager.STREAM_MUSIC,
                    AudioManager.ADJUST_SAME,
                    AudioManager.FLAG_SHOW_UI
                )
            } catch (e: Exception) {
                // Ignore if device restricts volume UI
            }
        }

        @JavascriptInterface
        fun requestRadioMetadataAsync(requestId: String, streamUrl: String, apiUrl: String) {
            Thread {
                var apiBody = ""
                var icyTitle = ""

                if (apiUrl.startsWith("https://")) {
                    try {
                        val conn = (java.net.URL(apiUrl).openConnection() as java.net.HttpURLConnection).apply {
                            requestMethod = "GET"
                            connectTimeout = 3500
                            readTimeout = 3500
                            instanceFollowRedirects = true
                            setRequestProperty("User-Agent", "Sync3Launcher/1.0")
                        }
                        try {
                            if (conn.responseCode in 200..299) {
                                val buf = ByteArray(4096)
                                val out = ByteArrayOutputStream()
                                var total = 0
                                conn.inputStream.use { input ->
                                    while (total < 65536) {
                                        val n = input.read(buf)
                                        if (n <= 0) break
                                        out.write(buf, 0, n)
                                        total += n
                                    }
                                }
                                apiBody = out.toString("UTF-8")
                            }
                        } finally {
                            conn.disconnect()
                        }
                    } catch (e: Exception) {
                        // Ignore API error and fall back to ICY stream title
                    }
                }

                if (apiBody.isBlank() && streamUrl.startsWith("https://")) {
                    try {
                        val conn = (java.net.URL(streamUrl).openConnection() as java.net.HttpURLConnection).apply {
                            requestMethod = "GET"
                            connectTimeout = 3500
                            readTimeout = 3500
                            instanceFollowRedirects = true
                            setRequestProperty("Icy-MetaData", "1")
                            setRequestProperty("User-Agent", "Sync3Launcher/1.0")
                        }
                        try {
                            val metaInt = conn.getHeaderFieldInt("icy-metaint", 0)
                            if (metaInt in 1..262144) {
                                conn.inputStream.use { input ->
                                    var skipped = 0
                                    val skipBuf = ByteArray(4096)
                                    while (skipped < metaInt) {
                                        val toRead = minOf(skipBuf.size, metaInt - skipped)
                                        val n = input.read(skipBuf, 0, toRead)
                                        if (n <= 0) break
                                        skipped += n
                                    }
                                    if (skipped == metaInt) {
                                        val lenByte = input.read()
                                        if (lenByte > 0) {
                                            val metaLen = lenByte * 16
                                            val metaBuf = ByteArray(metaLen)
                                            var readMeta = 0
                                            while (readMeta < metaLen) {
                                                val n = input.read(metaBuf, readMeta, metaLen - readMeta)
                                                if (n <= 0) break
                                                readMeta += n
                                            }
                                            val rawMeta = String(metaBuf, 0, readMeta, Charsets.UTF_8)
                                            val match = Regex("StreamTitle='(.*?)';").find(rawMeta)
                                            icyTitle = match?.groupValues?.getOrNull(1)?.trim().orEmpty()
                                        }
                                    }
                                }
                            }
                        } finally {
                            conn.disconnect()
                        }
                    } catch (e: Exception) {
                        // Ignore ICY probe failures
                    }
                }

                val payload = JSONObject().apply {
                    put("requestId", requestId)
                    put("apiBody", apiBody)
                    put("icyTitle", icyTitle)
                }.toString()
                val jsSafe = JSONObject.quote(payload)
                activity.runOnUiThread {
                    try {
                        activity.webView.evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('sync3-radio-meta', { detail: JSON.parse($jsSafe) }));",
                            null
                        )
                    } catch (e: Exception) {
                        // Ignore if WebView is not ready
                    }
                }
            }.start()
        }
    }
}
