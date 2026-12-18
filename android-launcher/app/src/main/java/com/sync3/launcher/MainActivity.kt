package com.sync3.launcher

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInfo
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
import android.media.session.MediaSession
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
import android.os.SystemClock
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
import java.io.BufferedReader
import java.io.ByteArrayOutputStream
import java.io.InputStreamReader
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap

class MainActivity : AppCompatActivity() {

    internal lateinit var webView: WebView
    private var cachedArtTrackKey: String = ""
    private var cachedArtDataUrl: String = ""
    private val queueThumbCache = object : LinkedHashMap<String, String>(64, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, String>?): Boolean {
            return size > 64
        }
    }
    private val appIconCache = HashMap<String, String>()
    private var brightnessObserver: ContentObserver? = null
    private var volumeObserver: ContentObserver? = null
    @Volatile private var lastReportedVolLevel: Int = -1
    @Volatile private var lastReportedVolMuted: Boolean = false
    @Volatile internal var lastAppVolumeWriteMs: Long = 0L
    @Volatile private var hfpClientProxy: BluetoothProfile? = null
    @Volatile private var a2dpSinkProxy: BluetoothProfile? = null
    private var btProfileListener: BluetoothProfile.ServiceListener? = null
    private var btAndCanbusReceiver: BroadcastReceiver? = null
    private val btDeviceBatteryMap = ConcurrentHashMap<String, Int>()
    private val btDeviceSignalMap = ConcurrentHashMap<String, Int>()
    private val btConnectedMacs = ConcurrentHashMap.newKeySet<String>()
    @Volatile internal var latestCanbusClimateJson: String = ""
    private val diagnosticEventLog = ArrayDeque<String>()
    @Volatile private var diagnosticSnifferActive: Boolean = false
    private var diagnosticReceiver: BroadcastReceiver? = null
    private val customDiagnosticActions = linkedSetOf<String>()
    private var settingsPollHandler: Handler? = null
    private var settingsPollRunnable: Runnable? = null
    private var lastWatchedSettingsSnapshot: Map<String, String> = emptyMap()
    @Volatile internal var lastAppBrightnessWriteMs: Long = 0L
    @Volatile internal var useSystemVolumeUi: Boolean = false
        private set

    companion object {
        private const val LAUNCHER_HOST = "appassets.androidplatform.net"
        private const val LAUNCHER_URL = "https://$LAUNCHER_HOST/index.html"
        private const val PERMISSIONS_REQUEST_CODE = 1001
        private const val PREFS_NAME = "sync3_launcher_prefs"
        private const val KEY_USE_SYSTEM_VOLUME_UI = "use_system_volume_ui"

        // Android hidden head-unit Bluetooth profiles (Sink / HFP Client)
        private const val PROFILE_A2DP_SINK = 11
        private const val PROFILE_HEADSET_CLIENT = 16

        private const val ACTION_HFP_CLIENT_AG_EVENT =
            "android.bluetooth.headsetclient.profile.action.AG_EVENT"
        private const val ACTION_HFP_CLIENT_CONN_CHANGED =
            "android.bluetooth.headsetclient.profile.action.CONNECTION_STATE_CHANGED"
        private const val ACTION_A2DP_SINK_CONN_CHANGED =
            "android.bluetooth.a2dp-sink.profile.action.CONNECTION_STATE_CHANGED"
        private const val ACTION_BT_BATTERY_CHANGED =
            "android.bluetooth.device.action.BATTERY_LEVEL_CHANGED"
        private const val EXTRA_BT_BATTERY_LEVEL =
            "android.bluetooth.device.extra.BATTERY_LEVEL"
        private const val EXTRA_AG_BATTERY_LEVEL =
            "android.bluetooth.headsetclient.extra.BATTERY_LEVEL"
        private const val EXTRA_AG_NETWORK_SIGNAL =
            "android.bluetooth.headsetclient.extra.NETWORK_SIGNAL_STRENGTH"
        private const val EXTRA_AG_NETWORK_STATUS =
            "android.bluetooth.headsetclient.extra.NETWORK_STATUS"

        // System volume & mute broadcasts (SWC / MCU knob / Android volume panel)
        private const val ACTION_VOLUME_CHANGED = "android.media.VOLUME_CHANGED_ACTION"
        private const val ACTION_STREAM_MUTE_CHANGED = "android.media.STREAM_MUTE_CHANGED_ACTION"
        private const val ACTION_MASTER_MUTE_CHANGED = "android.media.MASTER_MUTE_CHANGED_ACTION"
        private const val EXTRA_VOLUME_STREAM_TYPE = "android.media.EXTRA_VOLUME_STREAM_TYPE"

        // Common aftermarket Android head unit (Hizpo / QF001 / FYT / Topway / MTC) CANBUS climate actions
        private const val CANBUS_ACTION_TEMPERATURE = "com.canbus.temperature"
        private const val CANBUS_ACTION_QF_AIR = "com.qf.canbus.air"
        private const val CANBUS_ACTION_QF_AIR_INFO = "com.qf.action.AIR_INFO"
        private const val CANBUS_ACTION_SYU_AIR = "com.syu.canbus.air"
        private const val CANBUS_ACTION_TW_AIR = "com.tw.canbus.air"
        private const val CANBUS_ACTION_MTC_AIR = "com.microntek.canbus.air"

        private const val MAX_DIAG_LOG_ENTRIES = 160

        private val DIAGNOSTIC_BROADCAST_ACTIONS = listOf(
            // Standard & hidden Android Bluetooth Head-Unit (Sink / HFP Client) actions
            ACTION_HFP_CLIENT_AG_EVENT,
            ACTION_HFP_CLIENT_CONN_CHANGED,
            "android.bluetooth.headsetclient.profile.action.AUDIO_STATE_CHANGED",
            ACTION_A2DP_SINK_CONN_CHANGED,
            "android.bluetooth.pbapclient.profile.action.CONNECTION_STATE_CHANGED",
            ACTION_BT_BATTERY_CHANGED,
            BluetoothDevice.ACTION_ACL_CONNECTED,
            BluetoothDevice.ACTION_ACL_DISCONNECTED,
            BluetoothAdapter.ACTION_CONNECTION_STATE_CHANGED,
            // Vendor Head-Unit Bluetooth actions (QF001 / ROCO K706 / GocSdk / FYT / SYU / Topway / MTC)
            "com.qf.bt.status",
            "com.qf.bt.info",
            "com.qf.action.BT_STATE",
            "com.qf.action.BT_INFO",
            "com.qf.bt.battery",
            "com.qf.bt.signal",
            "com.goodocom.gocsdk.status",
            "com.goc.bt.status",
            "com.syu.bt.state",
            "com.syu.bt.info",
            "com.tw.bt.state",
            "com.microntek.bt.report",
            // CANBUS & Climate actions (Hizpo / QF001 / FYT / SYU / Topway / MTC / TS10 / XYAuto)
            CANBUS_ACTION_TEMPERATURE,
            "com.canbus.action.AIR",
            "com.canbus.air",
            CANBUS_ACTION_QF_AIR,
            CANBUS_ACTION_QF_AIR_INFO,
            "com.qf.action.CANBUS_DATA",
            "com.qf.canbus.data",
            "com.qf.car.air",
            "com.qf.car.info",
            "com.qf.mcu.data",
            "com.qf.broadcast.canbus",
            CANBUS_ACTION_SYU_AIR,
            "com.syu.canbus.data",
            "com.syu.ms.canbus",
            "com.syu.car.air",
            "com.syu.car.info",
            "com.syu.canbus.show",
            "com.fyt.canbus",
            "com.fyt.air",
            CANBUS_ACTION_TW_AIR,
            "com.tw.canbus.data",
            "com.tw.car.air",
            "com.tw.action.air",
            CANBUS_ACTION_MTC_AIR,
            "com.microntek.canbusdisplay",
            "com.microntek.canbus.data",
            "com.hct.canbus.air",
            "com.ts.can.air",
            "com.ts.canbus.air",
            "com.xyauto.canbus.air",
            "com.xyauto.air",
            "com.car.air",
            "com.car.canbus",
            "android.intent.action.CANBUS_DATA",
            "android.intent.action.AIR_INFO",
            "android.intent.action.AIR_CONDITION"
        )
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
        registerSystemVolumeObserver()
        initBluetoothProxies()
        registerBtAndCanbusReceiver()

        // Prevent the Back key from exiting the Home Launcher
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // Intentionally keep driver on the Sync 3 Home Launcher
            }
        })
    }

    override fun onDestroy() {
        stopDiagnosticSniffer()
        unregisterBtAndCanbusReceiver()
        releaseBluetoothProxies()
        unregisterSystemVolumeObserver()
        unregisterSystemBrightnessObserver()
        super.onDestroy()
    }

    override fun onResume() {
        super.onResume()
        enableFullscreenImmersiveMode()
        if (hfpClientProxy == null || a2dpSinkProxy == null) {
            initBluetoothProxies()
        }
        notifyWebPhoneDataUpdated()
        notifyWebBrightnessChanged(readSystemBrightnessPercent(), canWriteSystemSettings())
        syncSystemVolumeToWeb(showOverlay = false, force = true)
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
            initBluetoothProxies()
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

    internal fun notifyWebClimateUpdated() {
        if (!::webView.isInitialized) return
        runOnUiThread {
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-climate-updated'));",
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
            val streamMuted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                audio.isStreamMute(AudioManager.STREAM_MUSIC)
            } else {
                false
            }
            val masterMuted = try {
                audio.javaClass.getMethod("isMasterMute").invoke(audio) as? Boolean == true
            } catch (_: Exception) {
                false
            }
            val muted = streamMuted || masterMuted || curVol == 0
            val level30 = Math.round((curVol.toFloat() / maxVol.toFloat()) * 30f).coerceIn(0, 30)
            Pair(level30, muted)
        } catch (e: Exception) {
            Pair(14, false)
        }
    }

    internal fun syncSystemVolumeToWeb(showOverlay: Boolean, force: Boolean = false) {
        val (lvl, muted) = readSystemVolumeState()
        if (!force && lvl == lastReportedVolLevel && muted == lastReportedVolMuted) {
            return
        }
        lastReportedVolLevel = lvl
        lastReportedVolMuted = muted
        notifyWebVolumeChanged(lvl, muted, showOverlay)
    }

    internal fun notifyWebVolumeChanged(level: Int, muted: Boolean, showOverlay: Boolean = true) {
        lastReportedVolLevel = level
        lastReportedVolMuted = muted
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

    private fun registerSystemVolumeObserver() {
        try {
            val (initLvl, initMuted) = readSystemVolumeState()
            lastReportedVolLevel = initLvl
            lastReportedVolMuted = initMuted

            val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
                override fun onChange(selfChange: Boolean) {
                    super.onChange(selfChange)
                    val fromExternal = System.currentTimeMillis() - lastAppVolumeWriteMs > 400L
                    syncSystemVolumeToWeb(showOverlay = fromExternal && !useSystemVolumeUi, force = false)
                }
            }
            contentResolver.registerContentObserver(
                Settings.System.CONTENT_URI,
                true,
                observer
            )
            volumeObserver = observer
        } catch (_: Exception) {
            // Ignore on restricted ROMs
        }
    }

    private fun unregisterSystemVolumeObserver() {
        try {
            volumeObserver?.let { contentResolver.unregisterContentObserver(it) }
            volumeObserver = null
        } catch (_: Exception) {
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

    internal fun encodeQueueThumbCached(cacheKey: String, bitmap: Bitmap?): String {
        if (bitmap == null || cacheKey.isBlank()) return ""
        synchronized(queueThumbCache) {
            queueThumbCache[cacheKey]?.let { return it }
        }
        return try {
            val maxDim = 96
            val width = bitmap.width.coerceAtLeast(1)
            val height = bitmap.height.coerceAtLeast(1)
            val scale = minOf(maxDim.toFloat() / width.toFloat(), maxDim.toFloat() / height.toFloat(), 1f)
            val scaledW = (width * scale).toInt().coerceAtLeast(1)
            val scaledH = (height * scale).toInt().coerceAtLeast(1)
            val scaled = Bitmap.createScaledBitmap(bitmap, scaledW, scaledH, true)
            val out = ByteArrayOutputStream()
            scaled.compress(Bitmap.CompressFormat.JPEG, 78, out)
            if (scaled != bitmap) {
                scaled.recycle()
            }
            val dataUrl = "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
            synchronized(queueThumbCache) {
                queueThumbCache[cacheKey] = dataUrl
            }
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
    private fun initBluetoothProxies() {
        if (!hasBluetoothConnectPermission()) return
        try {
            val manager = getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager ?: return
            val adapter = manager.adapter ?: return
            if (btProfileListener == null) {
                btProfileListener = object : BluetoothProfile.ServiceListener {
                    override fun onServiceConnected(profile: Int, proxy: BluetoothProfile) {
                        when (profile) {
                            PROFILE_HEADSET_CLIENT -> {
                                hfpClientProxy = proxy
                                refreshConnectedDevicesFromProxy(proxy)
                            }
                            PROFILE_A2DP_SINK -> {
                                a2dpSinkProxy = proxy
                                refreshConnectedDevicesFromProxy(proxy)
                            }
                        }
                        notifyWebPhoneDataUpdated()
                    }

                    override fun onServiceDisconnected(profile: Int) {
                        when (profile) {
                            PROFILE_HEADSET_CLIENT -> hfpClientProxy = null
                            PROFILE_A2DP_SINK -> a2dpSinkProxy = null
                        }
                    }
                }
            }
            val listener = btProfileListener ?: return
            if (hfpClientProxy == null) {
                try {
                    adapter.getProfileProxy(applicationContext, listener, PROFILE_HEADSET_CLIENT)
                } catch (_: Exception) {
                    // Profile may not be exposed on all ROMs
                }
            }
            if (a2dpSinkProxy == null) {
                try {
                    adapter.getProfileProxy(applicationContext, listener, PROFILE_A2DP_SINK)
                } catch (_: Exception) {
                    // Profile may not be exposed on all ROMs
                }
            }
        } catch (_: Exception) {
            // Ignore Bluetooth proxy setup errors
        }
    }

    private fun releaseBluetoothProxies() {
        try {
            val manager = getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
            val adapter = manager?.adapter
            hfpClientProxy?.let { proxy ->
                try {
                    adapter?.closeProfileProxy(PROFILE_HEADSET_CLIENT, proxy)
                } catch (_: Exception) {}
            }
            a2dpSinkProxy?.let { proxy ->
                try {
                    adapter?.closeProfileProxy(PROFILE_A2DP_SINK, proxy)
                } catch (_: Exception) {}
            }
        } catch (_: Exception) {
            // Ignore cleanup errors
        } finally {
            hfpClientProxy = null
            a2dpSinkProxy = null
        }
    }

    @SuppressLint("MissingPermission")
    private fun refreshConnectedDevicesFromProxy(proxy: BluetoothProfile) {
        try {
            val connected = proxy.connectedDevices ?: return
            for (dev in connected) {
                val addr = dev.address ?: continue
                btConnectedMacs.add(addr)
                if (proxy === hfpClientProxy) {
                    readHfpClientAgEvents(dev)
                }
            }
        } catch (_: Exception) {
            // Ignore proxy query failures
        }
    }

    private fun registerBtAndCanbusReceiver() {
        if (btAndCanbusReceiver != null) return
        val filter = IntentFilter().apply {
            addAction(ACTION_HFP_CLIENT_AG_EVENT)
            addAction(ACTION_HFP_CLIENT_CONN_CHANGED)
            addAction(ACTION_A2DP_SINK_CONN_CHANGED)
            addAction(ACTION_BT_BATTERY_CHANGED)
            addAction(BluetoothDevice.ACTION_ACL_CONNECTED)
            addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED)
            addAction(CANBUS_ACTION_TEMPERATURE)
            addAction(CANBUS_ACTION_QF_AIR)
            addAction(CANBUS_ACTION_QF_AIR_INFO)
            addAction(CANBUS_ACTION_SYU_AIR)
            addAction(CANBUS_ACTION_TW_AIR)
            addAction(CANBUS_ACTION_MTC_AIR)
            addAction(ACTION_VOLUME_CHANGED)
            addAction(ACTION_STREAM_MUTE_CHANGED)
            addAction(ACTION_MASTER_MUTE_CHANGED)
        }

        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                val action = intent?.action ?: return
                val isVolumeAction =
                    action == ACTION_VOLUME_CHANGED ||
                    action == ACTION_STREAM_MUTE_CHANGED ||
                    action == ACTION_MASTER_MUTE_CHANGED
                if (!diagnosticSnifferActive && !isVolumeAction) {
                    recordDiagnosticIntent("CORE", intent)
                }
                when (action) {
                    ACTION_VOLUME_CHANGED,
                    ACTION_STREAM_MUTE_CHANGED -> {
                        val streamType = intent.getIntExtra(
                            EXTRA_VOLUME_STREAM_TYPE,
                            AudioManager.STREAM_MUSIC
                        )
                        if (streamType == AudioManager.STREAM_MUSIC || streamType == -1) {
                            val fromExternal =
                                System.currentTimeMillis() - lastAppVolumeWriteMs > 400L
                            syncSystemVolumeToWeb(
                                showOverlay = fromExternal && !useSystemVolumeUi,
                                force = false
                            )
                        }
                    }
                    ACTION_MASTER_MUTE_CHANGED -> {
                        val fromExternal = System.currentTimeMillis() - lastAppVolumeWriteMs > 400L
                        syncSystemVolumeToWeb(
                            showOverlay = fromExternal && !useSystemVolumeUi,
                            force = true
                        )
                    }
                    ACTION_HFP_CLIENT_AG_EVENT -> {
                        val dev = getParcelableDevice(intent)
                        val mac = dev?.address
                        val extras = intent.extras
                        if (!mac.isNullOrBlank() && extras != null) {
                            btConnectedMacs.add(mac)
                            extractAgEventsFromBundle(mac, extras)
                            notifyWebPhoneDataUpdated()
                        }
                    }
                    ACTION_HFP_CLIENT_CONN_CHANGED,
                    ACTION_A2DP_SINK_CONN_CHANGED -> {
                        val dev = getParcelableDevice(intent)
                        val mac = dev?.address
                        val state = intent.getIntExtra(
                            BluetoothProfile.EXTRA_STATE,
                            BluetoothProfile.STATE_DISCONNECTED
                        )
                        if (!mac.isNullOrBlank()) {
                            if (state == BluetoothProfile.STATE_CONNECTED) {
                                btConnectedMacs.add(mac)
                                if (dev != null) readHfpClientAgEvents(dev)
                            } else if (state == BluetoothProfile.STATE_DISCONNECTED) {
                                btConnectedMacs.remove(mac)
                                btDeviceSignalMap.remove(mac)
                            }
                            notifyWebPhoneDataUpdated()
                        }
                    }
                    ACTION_BT_BATTERY_CHANGED -> {
                        val dev = getParcelableDevice(intent)
                        val mac = dev?.address
                        val level = intent.getIntExtra(EXTRA_BT_BATTERY_LEVEL, -1)
                        if (!mac.isNullOrBlank() && level in 0..100) {
                            btDeviceBatteryMap[mac] = level
                            notifyWebPhoneDataUpdated()
                        }
                    }
                    BluetoothDevice.ACTION_ACL_CONNECTED -> {
                        val dev = getParcelableDevice(intent)
                        val mac = dev?.address
                        if (!mac.isNullOrBlank()) {
                            btConnectedMacs.add(mac)
                            if (dev != null) readHfpClientAgEvents(dev)
                            notifyWebPhoneDataUpdated()
                        }
                    }
                    BluetoothDevice.ACTION_ACL_DISCONNECTED -> {
                        val dev = getParcelableDevice(intent)
                        val mac = dev?.address
                        if (!mac.isNullOrBlank()) {
                            btConnectedMacs.remove(mac)
                            btDeviceSignalMap.remove(mac)
                            btDeviceBatteryMap.remove(mac)
                            notifyWebPhoneDataUpdated()
                        }
                    }
                    CANBUS_ACTION_TEMPERATURE,
                    CANBUS_ACTION_QF_AIR,
                    CANBUS_ACTION_QF_AIR_INFO,
                    CANBUS_ACTION_SYU_AIR,
                    CANBUS_ACTION_TW_AIR,
                    CANBUS_ACTION_MTC_AIR -> {
                        handleCanbusClimateIntent(intent)
                    }
                }
            }
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED)
            } else {
                @Suppress("DEPRECATION")
                registerReceiver(receiver, filter)
            }
            btAndCanbusReceiver = receiver
        } catch (_: Exception) {
            btAndCanbusReceiver = null
        }
    }

    private fun unregisterBtAndCanbusReceiver() {
        val receiver = btAndCanbusReceiver ?: return
        try {
            unregisterReceiver(receiver)
        } catch (_: Exception) {
            // Ignore if already unregistered
        } finally {
            btAndCanbusReceiver = null
        }
    }

    @Suppress("DEPRECATION")
    private fun getParcelableDevice(intent: Intent): BluetoothDevice? {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java)
            } else {
                intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE)
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun normalizeHfpBattery(raw: Int): Int {
        return when {
            raw in 0..5 -> (raw * 20).coerceIn(0, 100)
            raw in 6..100 -> raw
            else -> -1
        }
    }

    private fun normalizeHfpSignal(raw: Int): Int {
        return when {
            raw < 0 -> -1
            raw == 0 -> 0
            raw == 1 -> 1
            raw == 2 -> 2
            raw == 3 -> 3
            else -> 4
        }
    }

    private fun extractAgEventsFromBundle(mac: String, bundle: Bundle) {
        try {
            if (bundle.containsKey(EXTRA_AG_BATTERY_LEVEL)) {
                val rawBatt = bundle.getInt(EXTRA_AG_BATTERY_LEVEL, -1)
                val pct = normalizeHfpBattery(rawBatt)
                if (pct in 0..100) {
                    btDeviceBatteryMap[mac] = pct
                }
            }
            if (bundle.containsKey(EXTRA_AG_NETWORK_STATUS)) {
                val netStatus = bundle.getInt(EXTRA_AG_NETWORK_STATUS, -1)
                if (netStatus == 0) {
                    btDeviceSignalMap[mac] = 0
                }
            }
            if (bundle.containsKey(EXTRA_AG_NETWORK_SIGNAL)) {
                val rawSig = bundle.getInt(EXTRA_AG_NETWORK_SIGNAL, -1)
                val bars = normalizeHfpSignal(rawSig)
                if (bars in 0..4) {
                    btDeviceSignalMap[mac] = bars
                }
            }
        } catch (_: Exception) {
            // Ignore malformed AG event bundle
        }
    }

    private fun readHfpClientAgEvents(device: BluetoothDevice) {
        val proxy = hfpClientProxy ?: return
        val mac = device.address ?: return
        try {
            val method = proxy.javaClass.getMethod("getCurrentAgEvents", BluetoothDevice::class.java)
            val bundle = method.invoke(proxy, device) as? Bundle
            if (bundle != null) {
                extractAgEventsFromBundle(mac, bundle)
            }
        } catch (_: Exception) {
            // getCurrentAgEvents may not exist on all Android builds
        }
    }

    private fun parseTempToCelsius(raw: Any?): Double? {
        if (raw == null) return null
        if (raw is String) {
            val trimmed = raw.trim().uppercase(Locale.ROOT)
            if (trimmed == "LO" || trimmed == "LOW") return 15.5
            if (trimmed == "HI" || trimmed == "HIGH") return 29.5
            val num = Regex("-?\\d+(?:[.,]\\d+)?").find(trimmed)?.value?.replace(',', '.')?.toDoubleOrNull()
                ?: return null
            if (trimmed.contains("F") && !trimmed.contains("C")) {
                return (num - 32.0) * 5.0 / 9.0
            }
            return normalizeNumericTempToCelsius(num)
        }
        val num = when (raw) {
            is Number -> raw.toDouble()
            else -> return null
        }
        return normalizeNumericTempToCelsius(num)
    }

    private fun normalizeNumericTempToCelsius(num: Double): Double? {
        if (!num.isFinite()) return null
        // Common CANBUS encodings: direct °C (-45..55), tenths of °C (140..330), or °F (56..95)
        return when {
            num in -45.0..55.0 -> num
            num in 140.0..330.0 -> num / 10.0
            num in 56.0..95.0 -> (num - 32.0) * 5.0 / 9.0
            else -> null
        }
    }

    private fun extractFirstExtra(extras: Bundle, keys: Array<String>): Any? {
        for (key in keys) {
            if (extras.containsKey(key)) {
                @Suppress("DEPRECATION")
                val value = extras.get(key)
                if (value != null) return value
            }
        }
        return null
    }

    private fun handleCanbusClimateIntent(intent: Intent) {
        val extras = intent.extras ?: return
        try {
            val driverRaw = extractFirstExtra(
                extras,
                arrayOf("driverTemp", "leftTemp", "left_temp", "temp_left", "air_left_temp", "frontLeftTemp", "ltemp")
            )
            val passengerRaw = extractFirstExtra(
                extras,
                arrayOf("passengerTemp", "rightTemp", "right_temp", "temp_right", "air_right_temp", "frontRightTemp", "rtemp")
            )
            val outsideRaw = extractFirstExtra(
                extras,
                arrayOf("temperature", "outsideTemp", "outside_temp", "out_temp", "ambientTemp", "env_temp")
            )
            val fanRaw = extractFirstExtra(
                extras,
                arrayOf("fanSpeed", "windLevel", "wind_level", "air_wind", "blower")
            )
            val acRaw = extractFirstExtra(extras, arrayOf("ac", "acState", "ac_on", "air_ac"))
            val powerRaw = extractFirstExtra(extras, arrayOf("power", "airPower", "air_on", "hvac_on"))
            val dualRaw = extractFirstExtra(extras, arrayOf("dual", "dualState", "sync"))

            val driverC = parseTempToCelsius(driverRaw)
            val passengerC = parseTempToCelsius(passengerRaw)
            val outsideC = parseTempToCelsius(outsideRaw)
            val fanSpeed = (fanRaw as? Number)?.toInt()

            if (driverC == null && passengerC == null && outsideC == null && fanSpeed == null && acRaw == null && powerRaw == null) {
                return
            }

            val json = JSONObject().apply {
                put("sourceAction", intent.action ?: "")
                put("updatedAt", System.currentTimeMillis())
                if (driverC != null && driverC in 14.0..33.0) put("driverTempC", driverC)
                if (passengerC != null && passengerC in 14.0..33.0) put("passengerTempC", passengerC)
                if (outsideC != null && outsideC in -45.0..55.0) put("outsideTempC", outsideC)
                if (fanSpeed != null && fanSpeed in 0..8) put("fanSpeed", fanSpeed)
                if (acRaw is Boolean) put("ac", acRaw) else if (acRaw is Number) put("ac", acRaw.toInt() != 0)
                if (powerRaw is Boolean) put("power", powerRaw) else if (powerRaw is Number) put("power", powerRaw.toInt() != 0)
                if (dualRaw is Boolean) put("dual", dualRaw) else if (dualRaw is Number) put("dual", dualRaw.toInt() != 0)
            }
            latestCanbusClimateJson = json.toString()
            notifyWebClimateUpdated()
        } catch (_: Exception) {
            // Ignore malformed CANBUS climate intents
        }
    }

    @SuppressLint("MissingPermission")
    private fun isDeviceConnectedViaProxy(proxy: BluetoothProfile?, device: BluetoothDevice): Boolean {
        if (proxy == null) return false
        return try {
            proxy.getConnectionState(device) == BluetoothProfile.STATE_CONNECTED
        } catch (_: Exception) {
            false
        }
    }

    @SuppressLint("MissingPermission")
    internal fun isDeviceConnectedCompat(device: BluetoothDevice, @Suppress("UNUSED_PARAMETER") adapter: BluetoothAdapter): Boolean {
        if (isDeviceConnectedViaProxy(hfpClientProxy, device) || isDeviceConnectedViaProxy(a2dpSinkProxy, device)) {
            device.address?.let { btConnectedMacs.add(it) }
            return true
        }
        val mac = device.address
        if (!mac.isNullOrBlank() && btConnectedMacs.contains(mac)) {
            return true
        }
        try {
            val method = device.javaClass.getMethod("isConnected")
            val result = method.invoke(device)
            if (result is Boolean) {
                return result
            }
        } catch (_: Exception) {
            // isConnected hidden API may be restricted
        }
        return false
    }

    internal fun getDeviceBatteryCompat(device: BluetoothDevice, connected: Boolean): Int {
        if (connected) {
            readHfpClientAgEvents(device)
        }
        val mac = device.address
        if (!mac.isNullOrBlank()) {
            val cached = btDeviceBatteryMap[mac]
            if (cached != null && cached in 0..100) {
                return cached
            }
        }
        return try {
            val method = device.javaClass.getMethod("getBatteryLevel")
            val level = method.invoke(device) as? Int ?: -1
            if (level in 0..100) {
                if (!mac.isNullOrBlank()) btDeviceBatteryMap[mac] = level
                level
            } else {
                -1
            }
        } catch (_: Exception) {
            -1
        }
    }

    internal fun getDeviceSignalCompat(device: BluetoothDevice, connected: Boolean): Int {
        if (!connected) return -1
        readHfpClientAgEvents(device)
        val mac = device.address ?: return -1
        val cached = btDeviceSignalMap[mac]
        return if (cached != null && cached in 0..4) cached else -1
    }

    internal fun notifyWebDiagnosticsUpdated() {
        if (!::webView.isInitialized) return
        runOnUiThread {
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-diag-updated'));",
                    null
                )
            } catch (_: Exception) {
                // Ignore if WebView is not ready
            }
        }
    }

    private fun appendDiagnosticLine(line: String) {
        synchronized(diagnosticEventLog) {
            diagnosticEventLog.addFirst(line)
            while (diagnosticEventLog.size > MAX_DIAG_LOG_ENTRIES) {
                diagnosticEventLog.removeLast()
            }
        }
        notifyWebDiagnosticsUpdated()
    }

    private fun formatExtraValue(value: Any?): String {
        return when (value) {
            null -> "null"
            is ByteArray -> {
                val hex = value.take(32).joinToString(" ") { b ->
                    String.format(Locale.ROOT, "%02X", b.toInt() and 0xFF)
                }
                if (value.size > 32) "bytes[${value.size}]:[$hex ...]" else "bytes[${value.size}]:[$hex]"
            }
            is IntArray -> {
                val items = value.take(24).joinToString(",")
                if (value.size > 24) "ints[${value.size}]:[$items,...]" else "ints[${value.size}]:[$items]"
            }
            is ShortArray -> "shorts[${value.size}]:[${value.take(24).joinToString(",")}]"
            is FloatArray -> "floats[${value.size}]:[${value.take(16).joinToString(",")}]"
            is Array<*> -> "arr[${value.size}]:[${value.take(12).joinToString(",")}]"
            is BluetoothDevice -> {
                val name = try {
                    @SuppressLint("MissingPermission")
                    value.name
                } catch (_: Exception) {
                    null
                }
                "${name ?: "?"}(${value.address ?: "?"})"
            }
            is Bundle -> formatBundleSummary(value)
            else -> value.toString().take(120)
        }
    }

    @Suppress("DEPRECATION")
    private fun formatBundleSummary(bundle: Bundle?): String {
        if (bundle == null || bundle.isEmpty) return "(no extras)"
        val keys = try {
            bundle.keySet()
        } catch (_: Exception) {
            return "(unreadable extras)"
        }
        if (keys.isEmpty()) return "(no extras)"
        return keys.sorted().joinToString(", ") { key ->
            val v = try {
                bundle.get(key)
            } catch (_: Exception) {
                "<err>"
            }
            "$key=${formatExtraValue(v)}"
        }
    }

    private fun recordDiagnosticIntent(source: String, intent: Intent) {
        val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
        val action = intent.action ?: "(null-action)"
        val extrasStr = formatBundleSummary(intent.extras)
        appendDiagnosticLine("[$ts] [$source] $action | $extrasStr")
    }

    private fun queryFilteredSettingsMap(): Map<String, String> {
        val out = linkedMapOf<String, String>()
        val keyRegex = Regex(
            "(can|car|air|temp|hvac|climate|fan|wind|ac_|_ac|bt|bluetooth|qf|syu|fyt|tw_|mcu|goc|ford|focus|sync)",
            RegexOption.IGNORE_CASE
        )
        val tables = listOf(
            "sys" to Settings.System.CONTENT_URI,
            "glb" to Settings.Global.CONTENT_URI
        )
        for ((prefix, uri) in tables) {
            try {
                contentResolver.query(uri, arrayOf("name", "value"), null, null, null)?.use { cursor ->
                    val nameIdx = cursor.getColumnIndex("name")
                    val valIdx = cursor.getColumnIndex("value")
                    if (nameIdx >= 0 && valIdx >= 0) {
                        while (cursor.moveToNext()) {
                            val key = cursor.getString(nameIdx) ?: continue
                            if (keyRegex.containsMatchIn(key)) {
                                val value = cursor.getString(valIdx) ?: ""
                                out["$prefix.$key"] = value.take(120)
                            }
                        }
                    }
                }
            } catch (_: Exception) {
                // Ignore restricted settings tables
            }
        }
        return out
    }

    private fun registerDiagnosticReceiverLocked() {
        unregisterDiagnosticReceiverLocked()
        val filter = IntentFilter()
        val allActions = linkedSetOf<String>()
        allActions.addAll(DIAGNOSTIC_BROADCAST_ACTIONS)
        allActions.addAll(customDiagnosticActions)
        for (act in allActions) {
            if (act.isNotBlank()) filter.addAction(act)
        }

        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                if (intent == null) return
                recordDiagnosticIntent("LIVE", intent)
            }
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED)
            } else {
                @Suppress("DEPRECATION")
                registerReceiver(receiver, filter)
            }
            diagnosticReceiver = receiver
        } catch (_: Exception) {
            diagnosticReceiver = null
        }
    }

    private fun unregisterDiagnosticReceiverLocked() {
        val rx = diagnosticReceiver ?: return
        try {
            unregisterReceiver(rx)
        } catch (_: Exception) {
            // Ignore
        } finally {
            diagnosticReceiver = null
        }
    }

    internal fun startDiagnosticSniffer(): Boolean {
        diagnosticSnifferActive = true
        registerDiagnosticReceiverLocked()
        lastWatchedSettingsSnapshot = queryFilteredSettingsMap()

        if (settingsPollHandler == null) {
            settingsPollHandler = Handler(Looper.getMainLooper())
        }
        settingsPollRunnable?.let { settingsPollHandler?.removeCallbacks(it) }
        val runnable = object : Runnable {
            override fun run() {
                if (!diagnosticSnifferActive) return
                try {
                    val current = queryFilteredSettingsMap()
                    val prev = lastWatchedSettingsSnapshot
                    val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
                    for ((k, v) in current) {
                        val old = prev[k]
                        if (old != v) {
                            appendDiagnosticLine("[$ts] [SETTINGS_DIFF] $k: ${old ?: "<new>"} -> $v")
                        }
                    }
                    lastWatchedSettingsSnapshot = current
                } catch (_: Exception) {
                    // Ignore diff poll error
                }
                if (diagnosticSnifferActive) {
                    settingsPollHandler?.postDelayed(this, 1500L)
                }
            }
        }
        settingsPollRunnable = runnable
        settingsPollHandler?.postDelayed(runnable, 1500L)

        val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
        val count = DIAGNOSTIC_BROADCAST_ACTIONS.size + customDiagnosticActions.size
        appendDiagnosticLine("[$ts] [SNIFFER] Started listening ($count Intent actions + Settings.System/Global diff)")
        return true
    }

    internal fun stopDiagnosticSniffer(): Boolean {
        val wasActive = diagnosticSnifferActive
        diagnosticSnifferActive = false
        unregisterDiagnosticReceiverLocked()
        settingsPollRunnable?.let { settingsPollHandler?.removeCallbacks(it) }
        settingsPollRunnable = null
        if (wasActive) {
            val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
            appendDiagnosticLine("[$ts] [SNIFFER] Stopped")
        }
        return true
    }

    internal fun addCustomDiagnosticAction(action: String): Boolean {
        val cleaned = action.trim()
        if (cleaned.isBlank()) return false
        customDiagnosticActions.add(cleaned)
        if (diagnosticSnifferActive) {
            registerDiagnosticReceiverLocked()
        }
        val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
        appendDiagnosticLine("[$ts] [SNIFFER] Added custom action: $cleaned")
        return true
    }

    internal fun clearDiagnosticLog(): Boolean {
        synchronized(diagnosticEventLog) {
            diagnosticEventLog.clear()
        }
        notifyWebDiagnosticsUpdated()
        return true
    }

    internal fun getDiagnosticsStateJson(): String {
        val eventsArr = JSONArray()
        synchronized(diagnosticEventLog) {
            for (line in diagnosticEventLog) {
                eventsArr.put(line)
            }
        }
        val customArr = JSONArray()
        for (act in customDiagnosticActions) {
            customArr.put(act)
        }
        return JSONObject().apply {
            put("active", diagnosticSnifferActive)
            put("watchedActionCount", DIAGNOSTIC_BROADCAST_ACTIONS.size + customDiagnosticActions.size)
            put("customActions", customArr)
            put("events", eventsArr)
        }.toString()
    }

    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    internal fun scanVehicleDiagnosticsText(): String {
        val sb = StringBuilder()
        val nowStr = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.ROOT).format(Date())
        sb.appendLine("=== SYNC3 HEAD-UNIT DIAGNOSTICS ($nowStr) ===")
        sb.appendLine("Model: ${Build.MANUFACTURER} ${Build.MODEL} | Brand: ${Build.BRAND}")
        sb.appendLine("Device: ${Build.DEVICE} | Board: ${Build.BOARD} | Hardware: ${Build.HARDWARE}")
        sb.appendLine("Display: ${Build.DISPLAY}")
        sb.appendLine("Android: ${Build.VERSION.RELEASE} (SDK ${Build.VERSION.SDK_INT})")
        sb.appendLine()

        // 1. Bluetooth Raw State
        sb.appendLine("=== BLUETOOTH STATE ===")
        sb.appendLine("Perm BLUETOOTH_CONNECT: ${hasBluetoothConnectPermission()}")
        sb.appendLine("HFP Client Proxy (16): ${if (hfpClientProxy != null) hfpClientProxy!!.javaClass.name else "NULL"}")
        sb.appendLine("A2DP Sink Proxy (11): ${if (a2dpSinkProxy != null) a2dpSinkProxy!!.javaClass.name else "NULL"}")
        try {
            val btMgr = getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
            val adapter = btMgr?.adapter
            sb.appendLine("Adapter: enabled=${adapter?.isEnabled}, name=${adapter?.name ?: "?"}")
            if (adapter != null && hasBluetoothConnectPermission()) {
                val bonded = adapter.bondedDevices ?: emptySet()
                sb.appendLine("Bonded count: ${bonded.size}")
                for (dev in bonded) {
                    val mac = dev.address ?: "?"
                    val name = dev.name ?: "?"
                    val rawIsConn = try {
                        dev.javaClass.getMethod("isConnected").invoke(dev)?.toString() ?: "null"
                    } catch (e: Exception) {
                        "err:${e.javaClass.simpleName}"
                    }
                    val rawBatt = try {
                        dev.javaClass.getMethod("getBatteryLevel").invoke(dev)?.toString() ?: "null"
                    } catch (e: Exception) {
                        "err:${e.javaClass.simpleName}"
                    }
                    val hfpState = try {
                        hfpClientProxy?.getConnectionState(dev)?.toString() ?: "no-proxy"
                    } catch (e: Exception) {
                        "err"
                    }
                    val a2dpState = try {
                        a2dpSinkProxy?.getConnectionState(dev)?.toString() ?: "no-proxy"
                    } catch (e: Exception) {
                        "err"
                    }
                    val agEventsStr = try {
                        val proxy = hfpClientProxy
                        if (proxy != null) {
                            val b = proxy.javaClass.getMethod("getCurrentAgEvents", BluetoothDevice::class.java)
                                .invoke(proxy, dev) as? Bundle
                            formatBundleSummary(b)
                        } else {
                            "no-proxy"
                        }
                    } catch (e: Exception) {
                        "err:${e.javaClass.simpleName}"
                    }
                    sb.appendLine("  DEV: $name [$mac]")
                    sb.appendLine("    compatConn=${isDeviceConnectedCompat(dev, adapter)}, rawIsConn=$rawIsConn, hfp16=$hfpState, a2dp11=$a2dpState")
                    sb.appendLine("    rawBatt=$rawBatt, mapBatt=${btDeviceBatteryMap[mac] ?: -1}, mapSig=${btDeviceSignalMap[mac] ?: -1}")
                    sb.appendLine("    agEvents=$agEventsStr")
                }
            }
        } catch (e: Exception) {
            sb.appendLine("BT scan error: ${e.message}")
        }
        sb.appendLine()

        // 2. Filtered getprop
        sb.appendLine("=== GETPROP (CAN / BT / MCU / PLATFORM) ===")
        try {
            val proc = Runtime.getRuntime().exec(arrayOf("getprop"))
            val propRegex = Regex(
                "(qf|syu|fyt|tw|topway|canbus|can\\.|car\\.|air|hvac|mcu|goc|roco|xyauto|ts\\.|bluetooth|persist\\.sys|ro\\.build\\.display|ro\\.product\\.model)",
                RegexOption.IGNORE_CASE
            )
            var count = 0
            BufferedReader(InputStreamReader(proc.inputStream)).use { br ->
                var line = br.readLine()
                while (line != null && count < 85) {
                    if (propRegex.containsMatchIn(line)) {
                        sb.appendLine("  $line")
                        count++
                    }
                    line = br.readLine()
                }
            }
            if (count == 0) sb.appendLine("  (none matched)")
        } catch (e: Exception) {
            sb.appendLine("  getprop unavailable: ${e.message}")
        }
        sb.appendLine()

        // 3. Matched Settings.System / Global
        sb.appendLine("=== SETTINGS (SYSTEM & GLOBAL MATCHED) ===")
        val settingsMap = queryFilteredSettingsMap()
        if (settingsMap.isEmpty()) {
            sb.appendLine("  (none matched)")
        } else {
            settingsMap.entries.take(80).forEach { (k, v) ->
                sb.appendLine("  $k = $v")
            }
        }
        sb.appendLine()

        // 4. Matched CANBUS / Car / MCU / BT Packages & Exported Components
        sb.appendLine("=== PACKAGES (CAN / CAR / MCU / BT) ===")
        try {
            val flags = PackageManager.GET_RECEIVERS or
                PackageManager.GET_SERVICES or
                PackageManager.GET_PROVIDERS
            val pkgs: List<PackageInfo> = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                packageManager.getInstalledPackages(PackageManager.PackageInfoFlags.of(flags.toLong()))
            } else {
                packageManager.getInstalledPackages(flags)
            }
            val pkgRegex = Regex(
                "(canbus|can\\.|car|mcu|qf|syu|fyt|tw\\.|topway|xyauto|ts\\.|goc|goodocom|hvac|air|ford|focus|roco|bluetooth|bt\\.|dialer|zlink|carlink)",
                RegexOption.IGNORE_CASE
            )
            val skipRegex = Regex("^(com\\.google\\.android\\.(gms|gsf|webview|youtube|apps\\.maps|inputmethod)|com\\.android\\.(chrome|vending|providers\\.media))")
            val matched = pkgs
                .filter { pkgRegex.containsMatchIn(it.packageName) && !skipRegex.containsMatchIn(it.packageName) }
                .sortedBy { it.packageName }

            sb.appendLine("Matched packages: ${matched.size}")
            for (pkg in matched.take(45)) {
                sb.appendLine("PKG: ${pkg.packageName} (v${pkg.versionName ?: "?"})")
                pkg.services?.take(8)?.forEach { svc ->
                    sb.appendLine("  SVC: ${svc.name} [exp=${svc.exported}]")
                }
                pkg.receivers?.take(8)?.forEach { rcv ->
                    sb.appendLine("  RCV: ${rcv.name} [exp=${rcv.exported}]")
                }
                pkg.providers?.take(6)?.forEach { prv ->
                    sb.appendLine("  PRV: ${prv.authority} (${prv.name}) [exp=${prv.exported}]")
                }
            }
        } catch (e: Exception) {
            sb.appendLine("Package scan error: ${e.message}")
        }

        return sb.toString()
    }

    internal fun copyTextToClipboardCompat(text: String): Boolean {
        return try {
            val cm = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return false
            cm.setPrimaryClip(ClipData.newPlainText("Sync3 Diagnostics", text))
            true
        } catch (_: Exception) {
            false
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
                    val battery = activity.getDeviceBatteryCompat(dev, connected)
                    val signal = activity.getDeviceSignalCompat(dev, connected)
                    arr.put(
                        JSONObject().apply {
                            put("id", "bt-$addr")
                            put("name", if (name.isNotEmpty()) name else addr)
                            put("battery", battery)
                            put("signal", signal)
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
                val isPlaying = state?.state == PlaybackState.STATE_PLAYING
                val basePosMs = state?.position ?: 0L
                val posMs = if (isPlaying && state != null && state.lastPositionUpdateTime > 0L) {
                    val elapsed = (SystemClock.elapsedRealtime() - state.lastPositionUpdateTime).coerceAtLeast(0L)
                    val speed = if (state.playbackSpeed > 0f) state.playbackSpeed else 1f
                    val extrapolated = basePosMs + (elapsed * speed).toLong()
                    if (durationMs > 0L) extrapolated.coerceIn(0L, durationMs) else extrapolated.coerceAtLeast(0L)
                } else {
                    basePosMs.coerceAtLeast(0L)
                }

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

                val activeQueueIdRaw = state?.activeQueueItemId ?: MediaSession.QueueItem.UNKNOWN_ID
                val activeQueueIdStr =
                    if (activeQueueIdRaw != MediaSession.QueueItem.UNKNOWN_ID) activeQueueIdRaw.toString() else ""
                val queueTitleStr = controller.queueTitle?.toString()?.trim().orEmpty()
                val queueArr = JSONArray()
                val rawQueue = try {
                    controller.queue
                } catch (e: Exception) {
                    null
                }
                if (rawQueue != null && rawQueue.isNotEmpty()) {
                    val limit = minOf(rawQueue.size, 40)
                    for (i in 0 until limit) {
                        val qItem = rawQueue[i] ?: continue
                        val desc = qItem.description ?: continue
                        val qTitle = desc.title?.toString()?.trim().orEmpty()
                        val qArtist = desc.subtitle?.toString()?.trim().orEmpty()
                        val qAlbum = desc.description?.toString()?.trim().orEmpty()
                        if (qTitle.isEmpty() && qArtist.isEmpty()) continue
                        val uriStr = desc.iconUri?.toString()?.trim().orEmpty()
                        val qArt = when {
                            uriStr.startsWith("https://") || uriStr.startsWith("http://") -> uriStr
                            desc.iconBitmap != null -> activity.encodeQueueThumbCached(
                                "$pkg|${qItem.queueId}|$qTitle",
                                desc.iconBitmap
                            )
                            else -> ""
                        }
                        queueArr.put(
                            JSONObject().apply {
                                put("queueId", qItem.queueId.toString())
                                put("title", qTitle.ifEmpty { "Track ${i + 1}" })
                                put("artist", qArtist)
                                put("album", qAlbum)
                                put("artworkUrl", qArt)
                            }
                        )
                    }
                }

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
                    put("queueTitle", queueTitleStr)
                    put("activeQueueId", activeQueueIdStr)
                    put("queue", queueArr)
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
        fun skipToQueueItem(queueIdStr: String): Boolean {
            return try {
                val qid = queueIdStr.toLongOrNull() ?: return false
                val controller = activity.getPrimaryMediaController() ?: return false
                controller.transportControls.skipToQueueItem(qid)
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
                activity.lastAppVolumeWriteMs = System.currentTimeMillis()
                val maxVol = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
                val target = Math.round((level0To30.coerceIn(0, 30) / 30f) * maxVol).coerceIn(0, maxVol)
                val flags = if (activity.useSystemVolumeUi) AudioManager.FLAG_SHOW_UI else 0
                audio.setStreamVolume(AudioManager.STREAM_MUSIC, target, flags)
                activity.syncSystemVolumeToWeb(showOverlay = false, force = true)
            } catch (e: Exception) {
                // Ignore if device restricts volume
            }
        }

        @JavascriptInterface
        fun toggleSystemMute(): Boolean {
            return try {
                val audio = activity.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    ?: return false
                activity.lastAppVolumeWriteMs = System.currentTimeMillis()
                val flags = if (activity.useSystemVolumeUi) AudioManager.FLAG_SHOW_UI else 0
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_TOGGLE_MUTE, flags)
                }
                val (_, muted) = activity.readSystemVolumeState()
                activity.syncSystemVolumeToWeb(showOverlay = false, force = true)
                muted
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
                activity.lastAppVolumeWriteMs = System.currentTimeMillis()
                val direction =
                    if (delta > 0) AudioManager.ADJUST_RAISE else AudioManager.ADJUST_LOWER
                val flags = if (activity.useSystemVolumeUi) AudioManager.FLAG_SHOW_UI else 0
                audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, direction, flags)
                activity.syncSystemVolumeToWeb(showOverlay = false, force = true)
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

        @JavascriptInterface
        fun getCanbusClimateJson(): String = activity.latestCanbusClimateJson

        @JavascriptInterface
        fun getDiagnosticsStateJson(): String = activity.getDiagnosticsStateJson()

        @JavascriptInterface
        fun setDiagnosticSnifferActive(active: Boolean): Boolean {
            return if (active) activity.startDiagnosticSniffer() else activity.stopDiagnosticSniffer()
        }

        @JavascriptInterface
        fun addDiagnosticAction(action: String): Boolean = activity.addCustomDiagnosticAction(action)

        @JavascriptInterface
        fun clearDiagnosticLog(): Boolean = activity.clearDiagnosticLog()

        @JavascriptInterface
        fun scanVehicleDiagnostics(): String = activity.scanVehicleDiagnosticsText()

        @JavascriptInterface
        fun copyTextToClipboard(text: String): Boolean = activity.copyTextToClipboardCompat(text)
    }
}
