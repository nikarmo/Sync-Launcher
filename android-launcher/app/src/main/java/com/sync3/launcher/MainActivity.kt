package com.sync3.launcher

import android.Manifest
import android.annotation.SuppressLint
import android.app.UiModeManager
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
import android.content.res.Resources
import android.database.ContentObserver
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Rect
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.location.LocationManager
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
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import dalvik.system.PathClassLoader
import android.provider.CallLog
import android.provider.ContactsContract
import android.provider.Settings
import android.telecom.TelecomManager
import android.telephony.TelephonyManager
import android.util.Base64
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.window.TrustedPresentationThresholds
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.annotation.RequiresApi
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.util.function.Consumer
import java.io.File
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
    internal val appUpdater by lazy {
        AppUpdater(this) { state, percent ->
            dispatchToWeb(
                "sync3-android-update",
                JSONObject().put("state", state).put("percent", percent).toString()
            )
        }
    }
    internal val homeRole = HomeRole(this)
    internal val voiceGuide = VoiceGuide(this) { status ->
        dispatchToWeb("sync3-android-voice", JSONObject().put("status", status).toString())
    }
    internal val shareReceiver = ShareReceiver(this) { event, json -> dispatchToWeb(event, json) }
    private val radioListener: (String) -> Unit = { dispatchToWeb("sync3-android-radio-state", it) }
    /** Last call state sent to the web UI, so repeated broadcasts stay quiet. */
    private var ringingNumber: String? = null
    private var ringingOverBluetooth = false
    @Volatile private var isInFront = false
    /** False when an app that should have opened in a window covered the launcher instead */
    private var hiddenByDriver = false
    @Volatile internal var androidBarOnTop = false
    private var wantsBackgroundGps = false
    private val gpsListener: (String) -> Unit = { dispatchToWeb("sync3-android-gps", it) }
    private val volumeOverlay by lazy { VolumeOverlay(this) }
    private val carOverlay by lazy { CarOverlay(this) }
    @Volatile internal var carPopups = CarPopupSettings(JSONObject())
    @Volatile internal var volumeOverApps = false
    private val callOverlay by lazy {
        CallOverlay(this, onAnswer = {
            // Android refused: the launcher's own call screen offers the phone app instead
            if (!answerRingingCall()) bringToFront()
        }, onReject = {
            if (!rejectRingingCall()) bringToFront()
        })
    }
    private var ringingName = ""
    private var settingsForDeniedPermissions = false
    private var brightnessObserver: ContentObserver? = null
    private var volumeObserver: ContentObserver? = null
    private var connectedPhoneObserver: ContentObserver? = null
    @Volatile private var lastReportedVolLevel: Int = -1
    @Volatile private var lastReportedVolMuted: Boolean = false
    @Volatile internal var qfVolumeValue: Int = -1
    /** The head unit does not say what its loudest is: 32 on a K706, and more once it is heard */
    @Volatile private var qfVolumeMax: Int = 32
    /** The end of the scale that [readSystemVolumeState] answers in */
    internal val volumeMax: Int get() = if (qfVolumeValue >= 0) qfVolumeMax else 30
    @Volatile internal var qfVolumeMuted: Boolean = false
    /** What [qfVolumeValue] was before the launcher muted the music */
    private var volumeBeforeMute: Int? = null
    private var lastUnmuteMs = 0L
    private val volumeLogHandler = Handler(Looper.getMainLooper())
    @Volatile internal var lastAppVolumeWriteMs: Long = 0L
    @Volatile private var hfpClientProxy: BluetoothProfile? = null
    @Volatile private var a2dpSinkProxy: BluetoothProfile? = null
    private var btProfileListener: BluetoothProfile.ServiceListener? = null
    private var btAndCanbusReceiver: BroadcastReceiver? = null
    private val btDeviceBatteryMap = ConcurrentHashMap<String, Int>()
    /** Devices that told only one of six levels instead of a percentage */
    private val btCoarseBatteryMacs = ConcurrentHashMap.newKeySet<String>()
    private val btDeviceSignalMap = ConcurrentHashMap<String, Int>()
    private val btConnectedMacs = ConcurrentHashMap.newKeySet<String>()
    @Volatile internal var latestCanbusClimateJson: String = ""
    @Volatile private var lastCarClimate: CarData.Climate? = null
    /** Zero until the head unit tells it */
    @Volatile internal var carBatteryVolts = 0.0
    @Volatile internal var carDoors = 0
    @Volatile internal var isCarRolling = false
    private var speedSamples = 0
    private var lastSpeedSampleMs = 0L
    private val rollingHandler = Handler(Looper.getMainLooper())
    internal val doorQuiet by lazy { DoorQuiet(this) }
    private val warningChime by lazy { WarningChime(this) }
    /** Null until the head unit tells it */
    @Volatile internal var headlights: Boolean? = null
    /** Main thread only */
    /** Text and icon of the warning shown now */
    private var carWarning: Pair<String, String>? = null
    private val diagnosticLog = DiagnosticLog()
    @Volatile private var lastDiagnosticNoticeMs = 0L
    /** Services of QF001 units that carry the car's data and the buttons of the panel and the wheel */
    private val carDataListener by lazy {
        vendorListener("mcu_service", "RPC_RequestMcuInfoChangedListener", "RPC_RemoveMcuInfoChangedListener", "RPC_McuCallbackFinished")
    }
    /** Calls on the phone that is paired with the head unit */
    private val phoneListener by lazy {
        vendorListener(
            "bluetooth_server", "registerBluetoothCallBack", "unRegisterBluetoothCallBack", null,
            hideTexts = true, onMessage = ::onPhoneMessage
        )
    }
    private val alwaysListening by lazy { listOf(carDataListener, phoneListener) }
    @Volatile private var dialedOverBluetooth = false
    private val vendorListeners by lazy {
        listOf(
            carDataListener,
            phoneListener,
            vendorListener("util_service", "RPC_KeyEventChangedListener", "RPC_RemoveListener", null)
        )
    }
    @Volatile private var diagnosticSnifferActive: Boolean = false
    private var diagnosticReceiver: BroadcastReceiver? = null
    private val customDiagnosticActions = ConcurrentHashMap.newKeySet<String>()
    private val discoveredDiagnosticActions = ConcurrentHashMap.newKeySet<String>()
    /** Scans and polls take long enough to freeze the launcher anywhere else */
    private val diagnosticThread = lazy { HandlerThread("diagnostics").apply { start() } }
    private val diagnosticHandler by lazy { Handler(diagnosticThread.value.looper) }
    private var lastWatchedSettingsSnapshot: Map<String, String> = emptyMap()
    private var lastAudioStateSnapshot: String = ""
    private var lastGetpropSnapshot: Map<String, String> = emptyMap()
    @Volatile internal var lastAppBrightnessWriteMs: Long = 0L
    @Volatile internal var useSystemVolumeUi: Boolean = false
        private set
    @Volatile internal var autoSwitchCallToSpeaker: Boolean = false
        private set
    @Volatile private var lastAutoSpeakerSwitchMs: Long = 0L
    @Volatile private var autoStartEnabled: Boolean = false
    @Volatile private var autoStartReturnToLauncher: Boolean = true
    @Volatile private var autoStartReturnDelaySec: Int = 4
    @Volatile private var autoStartResumeMedia: Boolean = false
    @Volatile private var autoStartPackages: List<String> = emptyList()
    @Volatile private var autoStartInProgress: Boolean = false
    @Volatile private var lastScreenOffMs: Long = 0L
    @Volatile private var lastAutoStartRunMs: Long = 0L
    private val autoStartHandler = Handler(Looper.getMainLooper())

    companion object {
        // Survives activity recreation, so a crash loop is slowed down
        @Volatile private var lastRendererCrashMs: Long = -60_000L

        private const val APP_WINDOW_CHECK_MS = 2_500L
        private const val UNCOVERED_FRACTION = 0.8f
        private const val LAUNCHER_HOST = "appassets.androidplatform.net"
        private const val LAUNCHER_URL = "https://$LAUNCHER_HOST/index.html"
        private const val PERMISSIONS_REQUEST_CODE = 1001
        private const val PREFS_NAME = "sync3_launcher_prefs"
        private const val KEY_USE_SYSTEM_VOLUME_UI = "use_system_volume_ui"
        private const val KEY_AUTO_SWITCH_CALL_SPEAKER = "auto_switch_call_to_speaker"
        private const val KEY_AUTOSTART_JSON = "auto_start_config_json"
        private const val KEY_PERMISSIONS_ASKED = "permissions_asked"

        // Android hidden head-unit Bluetooth profiles (Sink / HFP Client)
        private const val PROFILE_A2DP_SINK = 11
        private const val PROFILE_HEADSET_CLIENT = 16

        private const val ACTION_HFP_CLIENT_AG_EVENT =
            "android.bluetooth.headsetclient.profile.action.AG_EVENT"
        private const val ACTION_HFP_CLIENT_CONN_CHANGED =
            "android.bluetooth.headsetclient.profile.action.CONNECTION_STATE_CHANGED"
        private const val ACTION_HFP_CLIENT_CALL_CHANGED =
            "android.bluetooth.headsetclient.profile.action.CALL_CHANGED"
        private const val ACTION_HFP_CLIENT_AUDIO_STATE_CHANGED =
            "android.bluetooth.headsetclient.profile.action.AUDIO_STATE_CHANGED"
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

        // System & QF001 MCU volume/mute broadcasts (SWC / MCU knob / Android volume panel)
        private const val ACTION_VOLUME_CHANGED = "android.media.VOLUME_CHANGED_ACTION"
        private const val ACTION_STREAM_MUTE_CHANGED = "android.media.STREAM_MUTE_CHANGED_ACTION"
        private const val ACTION_MASTER_MUTE_CHANGED = "android.media.MASTER_MUTE_CHANGED_ACTION"
        private const val EXTRA_VOLUME_STREAM_TYPE = "android.media.EXTRA_VOLUME_STREAM_TYPE"
        private const val ACTION_QF_VOLUME_CHANGED = "com.qf.action.VOLUME_CHANGED"
        private const val ACTION_QF_MUTE_EQ = "com.qf.action.MUTE_EQ"
        private const val ACTION_QF_CANSET_VOL = "com.xl.action.canset.vol"

        // QF001 / ROCO K706 native Bluetooth & Call broadcasts (discovered via QF_Bluetooth.apk)
        private const val SETTING_QF_CONNECTED_PHONE = "btConnectedName"
        private const val ACTION_QF_BT_STATE = "com.qf.action.BT_STATE"
        private const val ACTION_QF_BT_BATTERY = "com.qf.action.bt.battery"
        private const val ACTION_QF_BT_CALL_STATE = "com.qf.action.bt.call.state"
        private const val ACTION_QF_PHONE_CALL_START = "com.qf.action.PHONE_CALL_START"
        private const val ACTION_QF_PHONE_CALL_END = "com.qf.action.PHONE_CALL_END"
        private const val ACTION_QF_BT_ADAPTER_STATE = "com.qf.bluetooth.adapter.state"

        // Common aftermarket Android head unit (Hizpo / QF001 / FYT / Topway / MTC) CANBUS climate actions
        private const val CANBUS_ACTION_TEMPERATURE = "com.canbus.temperature"
        private const val CANBUS_ACTION_QF_AIR = "com.qf.canbus.air"
        private const val CANBUS_ACTION_QF_AIR_INFO = "com.qf.action.AIR_INFO"
        private const val CANBUS_ACTION_QF_AC_UPSYNC = "com.qf.ac.upsync"
        private const val CANBUS_ACTION_QF_AC_KEYSTATE = "com.qf.ac.keystate"
        private const val CANBUS_ACTION_QF_AC_POPUP = "com.qf.vehicle.action.ac_popup"
        private const val CANBUS_ACTION_SYU_AIR = "com.syu.canbus.air"
        private const val CANBUS_ACTION_TW_AIR = "com.tw.canbus.air"
        private const val CANBUS_ACTION_MTC_AIR = "com.microntek.canbus.air"

        /** The whole log is long and only goes into the copied or shared report */
        private const val DIAGNOSTIC_LINES_ON_SCREEN = 150
        private const val DIAGNOSTIC_POLL_MS = 1500L
        private val NOISY_SETTINGS = setOf("sys.launcher.status", "sys.next_alarm_formatted")
        private val MAC_ADDRESS = Regex("([0-9A-Fa-f]{2}):(?:[0-9A-Fa-f]{2}:){4}([0-9A-Fa-f]{2})")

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
            ACTION_QF_BT_STATE,
            ACTION_QF_BT_BATTERY,
            ACTION_QF_BT_CALL_STATE,
            ACTION_QF_PHONE_CALL_START,
            ACTION_QF_PHONE_CALL_END,
            ACTION_QF_BT_ADAPTER_STATE,
            ACTION_QF_VOLUME_CHANGED,
            ACTION_QF_MUTE_EQ,
            ACTION_QF_CANSET_VOL,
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
            CANBUS_ACTION_QF_AC_UPSYNC,
            CANBUS_ACTION_QF_AC_KEYSTATE,
            CANBUS_ACTION_QF_AC_POPUP,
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

    internal fun updateAutoSwitchCallToSpeaker(enabled: Boolean) {
        autoSwitchCallToSpeaker = enabled
        try {
            getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(KEY_AUTO_SWITCH_CALL_SPEAKER, enabled)
                .apply()
        } catch (e: Exception) {
            // Ignore preference write issues
        }
    }

    internal fun updateAutoStartConfigJson(rawJson: String) {
        parseAndApplyAutoStartJson(rawJson)
        try {
            getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_AUTOSTART_JSON, rawJson)
                .apply()
        } catch (_: Exception) {
            // Ignore preference write issues
        }
    }

    private fun parseAndApplyAutoStartJson(rawJson: String?) {
        if (rawJson.isNullOrBlank()) return
        try {
            val obj = JSONObject(rawJson)
            autoStartEnabled = obj.optBoolean("enabled", false)
            autoStartReturnToLauncher = obj.optBoolean("returnToLauncher", true)
            autoStartReturnDelaySec = obj.optInt("returnDelaySec", 4).coerceIn(1, 15)
            autoStartResumeMedia = obj.optBoolean("resumeMedia", false)
            val arr = obj.optJSONArray("packages")
            val pkgs = mutableListOf<String>()
            if (arr != null) {
                for (i in 0 until minOf(arr.length(), 6)) {
                    val pkg = arr.optString(i, "").trim()
                    if (pkg.isNotEmpty() && pkg != packageName) {
                        pkgs.add(pkg)
                    }
                }
            }
            autoStartPackages = pkgs
        } catch (_: Exception) {
            // Ignore malformed auto-start config
        }
    }

    internal fun runAutoStartSequence(trigger: String, forceManual: Boolean = false): Boolean {
        if (!forceManual && !autoStartEnabled) return false
        if (autoStartInProgress) return false
        val pkgs = autoStartPackages
        // Internet radio that comes back on its own must not be talked over by another player
        val resumeMedia = autoStartResumeMedia && !RadioPlaybackService.shouldResume(this)
        val returnToLauncher = autoStartReturnToLauncher
        val returnDelayMs = autoStartReturnDelaySec.coerceIn(1, 15) * 1000L
        if (pkgs.isEmpty() && !resumeMedia) return false

        autoStartInProgress = true
        lastAutoStartRunMs = System.currentTimeMillis()
        val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
        appendDiagnosticLine(
            "[$ts] [AUTOSTART] Trigger=$trigger pkgs=${pkgs.joinToString(",")} resumeMedia=$resumeMedia return=${returnToLauncher}(${autoStartReturnDelaySec}s)"
        )

        var launchedCount = 0
        var delayMs = if (forceManual) 150L else 1800L
        for (pkg in pkgs) {
            val launchAt = delayMs
            autoStartHandler.postDelayed({
                try {
                    val launchIntent = packageManager.getLaunchIntentForPackage(pkg)
                    if (launchIntent != null) {
                        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        startActivity(launchIntent)
                    }
                } catch (_: Exception) {}
            }, launchAt)
            launchedCount++
            delayMs += 1300L
        }

        if (resumeMedia) {
            val mediaDelay = delayMs + 500L
            autoStartHandler.postDelayed({
                try {
                    val controller = getPrimaryMediaController(fromAnyApp = true)
                    if (controller != null) {
                        controller.transportControls.play()
                    } else {
                        dispatchFallbackMediaKey(KeyEvent.KEYCODE_MEDIA_PLAY)
                    }
                } catch (_: Exception) {}
            }, mediaDelay)
        }

        val finishDelay = if (launchedCount > 0 && returnToLauncher) {
            delayMs + returnDelayMs
        } else {
            delayMs + 600L
        }

        if (launchedCount > 0 && returnToLauncher) {
            autoStartHandler.postDelayed({
                try {
                    bringToFront()
                } catch (_: Exception) {}
                autoStartInProgress = false
            }, finishDelay)
        } else {
            autoStartHandler.postDelayed({
                autoStartInProgress = false
            }, finishDelay)
        }
        return true
    }

    private fun bringToFront() {
        startActivity(
            Intent(this, MainActivity::class.java).addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
        )
    }

    /** The launcher shows its own call screen; the overlay is only for calls over other apps. */
    private fun updateCallOverlay() {
        val number = ringingNumber
        if (number != null && !isInFront) callOverlay.show(ringingName, number) else callOverlay.hide()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefs = try {
            getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        } catch (e: Exception) {
            null
        }
        useSystemVolumeUi = prefs?.getBoolean(KEY_USE_SYSTEM_VOLUME_UI, false) ?: false
        autoSwitchCallToSpeaker = prefs?.getBoolean(KEY_AUTO_SWITCH_CALL_SPEAKER, false) ?: false
        parseAndApplyAutoStartJson(prefs?.getString(KEY_AUTOSTART_JSON, null))

        enableFullscreenImmersiveMode()
        requestStartupPermissionsIfNeeded()

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain(LAUNCHER_HOST)
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            setBackgroundColor(Color.BLACK)
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            overScrollMode = View.OVER_SCROLL_NEVER
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                setGeolocationEnabled(true)
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = false
                allowContentAccess = false
                cacheMode = WebSettings.LOAD_DEFAULT
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                // Android's font size would enlarge the texts but not the buttons around them;
                // the launcher has an interface scale of its own that enlarges both
                textZoom = 100
                // Lets index.html choose the page width on head units with a made-up density
                useWideViewPort = true
                loadWithOverviewMode = true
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

                @RequiresApi(Build.VERSION_CODES.O)
                override fun onRenderProcessGone(
                    view: WebView?,
                    detail: RenderProcessGoneDetail?
                ): Boolean {
                    // Returning false would kill the whole launcher; rebuild just the page instead
                    val nowMs = SystemClock.elapsedRealtime()
                    val crashedRecently = nowMs - lastRendererCrashMs < 30_000L
                    lastRendererCrashMs = nowMs
                    ErrorLog.write("WEBVIEW", "Page process gone, crashed=${detail?.didCrash()}")
                    destroyWebView()
                    autoStartHandler.postDelayed({ recreate() }, if (crashedRecently) 5000L else 300L)
                    return true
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
        webView.viewTreeObserver.addOnGlobalLayoutListener(::watchAndroidBar)
        RadioPlaybackService.onStateChanged = radioListener
        BackgroundGpsService.onFix = gpsListener
        AppWindowActivity.isLauncherVisible = { isInFront }
        AppWindowActivity.onClosed = ::notifyWebWindowClosed
        webView.loadUrl(LAUNCHER_URL)

        registerSystemBrightnessObserver()
        registerSystemVolumeObserver()
        initBluetoothProxies()
        registerBtAndCanbusReceiver()
        // savedInstanceState is only set when Android recreates a running launcher, not after ignition
        if (autoStartEnabled && savedInstanceState == null) {
            runAutoStartSequence(trigger = "COLD_BOOT", forceManual = false)
        }

        // Prevent the Back key from exiting the Home Launcher
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // Intentionally keep driver on the Sync 3 Home Launcher
            }
        })
    }

    override fun onDestroy() {
        if (RadioPlaybackService.onStateChanged === radioListener) {
            RadioPlaybackService.onStateChanged = null
        }
        if (BackgroundGpsService.onFix === gpsListener) {
            BackgroundGpsService.onFix = null
            BackgroundGpsService.stop()
        }
        AppWindowActivity.onClosed = null
        callOverlay.hide()
        volumeOverlay.hide()
        carOverlay.hide()
        voiceGuide.release()
        shareReceiver.release()
        autoStartHandler.removeCallbacksAndMessages(null)
        rollingHandler.removeCallbacksAndMessages(null)
        warningChime.stop()
        stopDiagnosticSniffer()
        if (diagnosticThread.isInitialized()) diagnosticThread.value.quit()
        synchronized(this) { alwaysListening.forEach { it.stop() } }
        unregisterBtAndCanbusReceiver()
        connectedPhoneObserver?.let { contentResolver.unregisterContentObserver(it) }
        releaseBluetoothProxies()
        unregisterSystemVolumeObserver()
        unregisterSystemBrightnessObserver()
        destroyWebView()
        super.onDestroy()
    }

    override fun startActivityForResult(intent: Intent, requestCode: Int, options: Bundle?) {
        if (intent.component?.className != AppWindowActivity::class.java.name) AppWindowActivity.allowCovering()
        super.startActivityForResult(intent, requestCode, options)
    }

    /** Without this an old WebView would keep playing radio and polling behind a recreated launcher. */
    private fun destroyWebView() {
        if (!::webView.isInitialized) return
        try {
            (webView.parent as? ViewGroup)?.removeView(webView)
            webView.destroy()
        } catch (_: Exception) {
            // Already destroyed
        }
    }

    override fun onStart() {
        super.onStart()
        isInFront = true
        BackgroundGpsService.isLauncherVisible = true
        AppWindowActivity.launcherShownAt = SystemClock.elapsedRealtime()
        notifyWebVisible(true)
        updateCallOverlay()
        volumeOverlay.hide()
        carOverlay.hide()
        // Android may have dropped it while the radio slept
        shareReceiver.start()
        doorQuiet.restoreSound()
        startCarDataListener()
    }

    override fun onStop() {
        isInFront = false
        BackgroundGpsService.isLauncherVisible = false
        hiddenByDriver = !AppWindowActivity.isCoveredByWindow()
        notifyWebVisible(false)
        updateCallOverlay()
        showCarWarningOverApps()
        super.onStop()
    }

    /** Home pressed in the launcher leads to its home screen; coming back from an app keeps the place. */
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val wasInFront = hasWindowFocus() && intent.flags and Intent.FLAG_ACTIVITY_BROUGHT_TO_FRONT == 0
        if (wasInFront && intent.hasCategory(Intent.CATEGORY_HOME)) dispatchToWeb("sync3-android-home", "null")
    }

    override fun onResume() {
        super.onResume()
        enableFullscreenImmersiveMode()
        // Also right after the driver has allowed the location
        updateBackgroundGps(wantsBackgroundGps)
        if (hfpClientProxy == null || a2dpSinkProxy == null) {
            initBluetoothProxies()
        }
        notifyWebPhoneDataUpdated()
        notifyWebBrightnessChanged(readSystemBrightnessPercent(), canWriteSystemSettings())
        syncSystemVolumeToWeb(showOverlay = false, force = true)
    }

    internal fun updateBackgroundGps(enabled: Boolean) {
        wantsBackgroundGps = enabled
        if (!enabled) BackgroundGpsService.stop() else if (isInFront) BackgroundGpsService.start(this)
    }

    @SuppressLint("DiscouragedApi", "InternalInsetResource") // The insets are empty while the bar is hidden
    internal fun androidBarHeight(): Int {
        val id = resources.getIdentifier("status_bar_height", "dimen", "android")
        return if (id == 0) 0 else resources.getDimensionPixelSize(id)
    }

    /** Android shows its own bar over the launcher, although hidden, as long as an app is in a window. */
    private fun watchAndroidBar() {
        val visible = Rect().also(webView::getWindowVisibleDisplayFrame)
        val origin = IntArray(2).also(webView::getLocationOnScreen)
        val onTop = visible.top > origin[1]
        if (onTop == androidBarOnTop) return
        androidBarOnTop = onTop
        webView.evaluateJavascript("window.dispatchEvent(new Event('sync3-android-bar'));", null)
    }

    private fun notifyWebWindowClosed(packageName: String) =
        dispatchToWeb("sync3-android-window-closed", JSONObject().put("packageName", packageName).toString())

    /** The UI keeps the places of app windows under a full-screen app and opens them again after it. */
    private fun notifyWebVisible(visible: Boolean) = dispatchToWeb(
        "sync3-android-visible",
        JSONObject().put("visible", visible).put("byDriver", hiddenByDriver).toString()
    )

    /** Tells the UI whether another app's window covers a part of the launcher. */
    private fun notifyWebCovered(covered: Boolean, touchX: Float? = null) {
        AppWindowActivity.onLauncherCovered(covered)
        if (!::webView.isInitialized) return
        webView.evaluateJavascript(
            "window.dispatchEvent(new CustomEvent('sync3-android-covered'," +
                "{detail:{covered:$covered,touchX:$touchX}}));",
            null
        )
    }

    private val uncoveredListener = Consumer<Boolean> { uncovered -> notifyWebCovered(!uncovered) }

    /** Android 15+ reports it without a touch; older versions only mark the touches. */
    private fun watchCovered(watch: Boolean) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) return
        try {
            windowManager.unregisterTrustedPresentationListener(uncoveredListener)
        } catch (_: Exception) {
            // It was not registered
        }
        val token = window.decorView.windowToken
        if (!watch || token == null) return
        try {
            windowManager.registerTrustedPresentationListener(
                token,
                TrustedPresentationThresholds(0.9f, UNCOVERED_FRACTION, 300),
                mainExecutor,
                uncoveredListener
            )
        } catch (e: Exception) {
            ErrorLog.write("AppWindow", "${e.javaClass.simpleName}: ${e.message}")
        }
    }

    /** Android reports only changes and may miss one; asked anew, it tells when nothing covers the launcher. */
    internal fun checkUncovered() = runOnUiThread { if (isInFront) watchCovered(true) }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        watchCovered(true)
    }

    override fun onDetachedFromWindow() {
        watchCovered(false)
        super.onDetachedFromWindow()
    }

    override fun dispatchTouchEvent(event: MotionEvent): Boolean {
        if (
            event.actionMasked == MotionEvent.ACTION_DOWN &&
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
        ) {
            val covering = MotionEvent.FLAG_WINDOW_IS_OBSCURED or
                MotionEvent.FLAG_WINDOW_IS_PARTIALLY_OBSCURED
            val width = window.decorView.width.coerceAtLeast(1)
            val covered = event.flags and covering != 0
            // Samsung does not mark touches beside a floating window; Android 15+ tells without them
            if (covered || Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
                notifyWebCovered(covered, event.x / width)
            }
        }
        return super.dispatchTouchEvent(event)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            enableFullscreenImmersiveMode()
            // Registering again makes Android report once more that nothing covers the launcher
            watchCovered(true)
        }
        if (::webView.isInitialized) {
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('sync3-android-window-focus'," +
                    "{detail:{focused:$hasFocus}}));",
                null
            )
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == PERMISSIONS_REQUEST_CODE) {
            // Android stops asking after repeated refusals; the app settings are then the only way
            val denied = permissions.filterIndexed { i, _ ->
                grantResults.getOrNull(i) != PackageManager.PERMISSION_GRANTED
            }
            if (
                settingsForDeniedPermissions &&
                denied.isNotEmpty() &&
                denied.none { ActivityCompat.shouldShowRequestPermissionRationale(this, it) }
            ) {
                openAppSettingsScreen()
            }
            settingsForDeniedPermissions = false
            initBluetoothProxies()
            notifyWebPhoneDataUpdated()
            startupPermissionsAsked = true
        }
    }

    /** Sends a DOM event to the launcher page; [detailJson] must be valid JSON. */
    private fun dispatchToWeb(event: String, detailJson: String) {
        if (!::webView.isInitialized) return
        runOnUiThread {
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('$event', { detail: $detailJson }));",
                    null
                )
            } catch (_: Exception) {
                // Page is not ready
            }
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

    /** A call is ringing. Broadcasts repeat, and only some of them carry the number. */
    private fun onCallRinging(number: String?, contactName: String? = null, overBluetooth: Boolean) {
        val known = number?.trim().orEmpty().ifEmpty { ringingNumber.orEmpty() }
        if (ringingNumber == known) return
        ringingNumber = known
        ringingOverBluetooth = overBluetooth
        ringingName = contactName?.takeIf { it.isNotBlank() } ?: lookUpContactName(known)
        updateCallOverlay()
        dispatchToWeb(
            "sync3-android-call-ringing",
            JSONObject()
                .put("phone", known)
                .put("name", ringingName)
                .toString()
        )
    }

    private fun onCallActive() {
        if (ringingNumber == null) return
        ringingNumber = null
        updateCallOverlay()
        dispatchToWeb("sync3-android-call-answered", "{}")
    }

    private fun lookUpContactName(number: String): String {
        if (number.isEmpty() || !hasPermission(Manifest.permission.READ_CONTACTS)) return ""
        return try {
            contentResolver.query(
                Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number)),
                arrayOf(ContactsContract.PhoneLookup.DISPLAY_NAME),
                null,
                null,
                null
            )?.use { if (it.moveToFirst()) it.getString(0).orEmpty() else "" }.orEmpty()
        } catch (_: Exception) {
            ""
        }
    }

    private fun notifyWebCallEnded() {
        ringingNumber = null
        updateCallOverlay()
        if (!::webView.isInitialized) return
        runOnUiThread {
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-call-ended'));",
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

    /** The head unit's own number where it tells one, so that both show the same; else 0 to 30 */
    internal fun readSystemVolumeState(): Pair<Int, Boolean> {
        // On QF001 / Hizpo S8 head units, the MCU controls hardware DSP volume via com.qf.action.VOLUME_CHANGED
        // while AudioManager.STREAM_MUSIC often remains static. Prefer live QF001 volume once observed.
        val qfVol = qfVolumeValue
        if (qfVol >= 0) {
            return Pair(qfVol, qfVolumeMuted || qfVol == 0)
        }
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

    /** [flags] can show Android's volume bar, which is wrong for a mute the driver did not ask for */
    internal fun setMusicMuted(muted: Boolean, flags: Int = 0) {
        val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
        lastAppVolumeWriteMs = System.currentTimeMillis()
        if (muted) {
            if (volumeBeforeMute == null || qfVolumeValue > 0) volumeBeforeMute = qfVolumeValue
            lastUnmuteMs = 0L
        } else {
            lastUnmuteMs = SystemClock.elapsedRealtime()
        }
        logMute(if (muted) "muting" else "unmuting")
        try {
            audio.adjustStreamVolume(
                AudioManager.STREAM_MUSIC,
                if (muted) AudioManager.ADJUST_MUTE else AudioManager.ADJUST_UNMUTE,
                flags
            )
        } catch (e: SecurityException) {
            ErrorLog.write("VOLUME", "Could not mute", e)
        }
        qfVolumeMuted = muted && qfVolumeValue >= 0
        if (!muted) {
            // The head unit tells of a mute as volume 0, and does not always take that back
            volumeBeforeMute?.let { if (qfVolumeValue == 0) qfVolumeValue = it }
            volumeBeforeMute = null
        }
        syncSystemVolumeToWeb(showOverlay = false, force = true)
        volumeLogHandler.postDelayed({ logMute("2 s later") }, 2000L)
    }

    /** A late echo of the mute that has just ended */
    private fun isEchoOfMute() = SystemClock.elapsedRealtime() - lastUnmuteMs < 1500L && lastUnmuteMs > 0L

    private fun logMute(moment: String) {
        val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
        val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.US).format(Date())
        appendDiagnosticLine(
            "[$ts] [MUTE] $moment: unit=$qfVolumeValue muted=$qfVolumeMuted, " +
                "android=${audio.getStreamVolume(AudioManager.STREAM_MUSIC)} muted=${audio.isStreamMute(AudioManager.STREAM_MUSIC)}"
        )
    }

    internal fun syncSystemVolumeToWeb(showOverlay: Boolean, force: Boolean = false) {
        val (lvl, muted) = readSystemVolumeState()
        // The radio repeats its volume, e.g. when a call starts, and that is no reason to show it
        val changed = lvl != lastReportedVolLevel || muted != lastReportedVolMuted
        if (!force && !changed) return
        notifyWebVolumeChanged(lvl, muted, showOverlay && changed)
    }

    internal fun notifyWebVolumeChanged(level: Int, muted: Boolean, showOverlay: Boolean = true) {
        lastReportedVolLevel = level
        lastReportedVolMuted = muted
        if (!::webView.isInitialized) return
        runOnUiThread {
            if (showOverlay && !isInFront && volumeOverApps) volumeOverlay.show(level, volumeMax, muted)
            val showInPage = showOverlay && isInFront
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-volume', { detail: { level: $level, max: $volumeMax, muted: $muted, showOverlay: $showInPage } }));",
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
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            perms.add(Manifest.permission.ANSWER_PHONE_CALLS)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            perms.add(Manifest.permission.BLUETOOTH_CONNECT)
        }
        return perms
    }

    /** True once Android has shown our permission request at least once on this device. */
    private var startupPermissionsAsked: Boolean
        get() = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getBoolean(KEY_PERMISSIONS_ASKED, false)
        set(value) = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_PERMISSIONS_ASKED, value).apply()

    private fun openAppSettingsScreen() {
        try {
            startActivity(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))
            )
        } catch (_: Exception) {
            // Not available on this head unit
        }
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
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            phonePerms.add(Manifest.permission.ANSWER_PHONE_CALLS)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            phonePerms.add(Manifest.permission.BLUETOOTH_CONNECT)
        }
        val missing = phonePerms.filter { perm ->
            ContextCompat.checkSelfPermission(this, perm) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isNotEmpty()) {
            runOnUiThread {
                settingsForDeniedPermissions = missing.none {
                    ActivityCompat.shouldShowRequestPermissionRationale(this, it)
                } && startupPermissionsAsked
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

    /** A connected phone comes first; the head unit's own SIM card is for driving without one. */
    @SuppressLint("MissingPermission")
    internal fun placeCallOrDial(telUri: String): Boolean {
        val number = Uri.decode(telUri.substringAfter(':'))
        if (number.isNotBlank() && isPhoneConnected()) {
            // The radio may have restarted the service
            synchronized(this) { start(listOf(phoneListener)) }
            val way = when {
                // Which of the two texts is the name is not documented, so both are the number
                phoneListener.call("dialing", number, number) -> "bluetooth_server"
                dialOnBluetoothPhone(number) -> "HeadsetClient"
                else -> null
            }
            dialedOverBluetooth = way != null
            val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
            appendDiagnosticLine("[$ts] [CALL] on the phone -> ${way ?: "refused, opening the phone app"}")
            return way != null || openNativeHeadUnitPhone()
        }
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

    /** Edges are fractions (0..1) of the launcher screen. False when the app is not installed. */
    internal fun openAppInWindow(
        packageName: String,
        uri: String,
        left: Double,
        top: Double,
        right: Double,
        bottom: Double
    ): Boolean {
        val intent = AppWindow.intentFor(this, packageName, uri) ?: return false
        runOnUiThread {
            val origin = IntArray(2).also(webView::getLocationOnScreen)
            val bounds = Rect(
                origin[0] + (left * webView.width).toInt(),
                origin[1] + (top * webView.height).toInt(),
                origin[0] + (right * webView.width).toInt(),
                origin[1] + (bottom * webView.height).toInt()
            )
            try {
                AppWindowActivity.show(this, packageName, uri, bounds)
                AppWindowActivity.onWindowOpened()
            } catch (e: Exception) {
                ErrorLog.write("AppWindow", "${e.javaClass.simpleName}: ${e.message}")
                try {
                    startActivity(intent)
                } catch (_: Exception) {
                    return@runOnUiThread
                }
            }
            // A full-screen app stops the launcher; behind a floating window it stays visible
            webView.postDelayed({
                val windowed = isInFront || AppWindowActivity.isOpen(packageName)
                if (!windowed) ErrorLog.write("AppWindow", "$packageName is full screen: ${AppWindow.support(this)}")
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-app-window'," +
                        "{detail:{windowed:$windowed}}));",
                    null
                )
            }, APP_WINDOW_CHECK_MS)
        }
        return true
    }

    internal fun openDeveloperOptions(): Boolean = try {
        startActivity(
            Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        true
    } catch (e: Exception) {
        false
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
            "com.qf.bluetooth",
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

    internal fun findNativeDspPackage(): String {
        val candidates = listOf(
            "com.qf.soundeffect",
            "com.carsyso.soundeffect",
            "com.syu.eq",
            "com.tw.eq",
            "com.microntek.eq",
            "com.ts.eq",
            "com.xyauto.eq",
            "com.android.musicfx"
        )
        for (pkg in candidates) {
            try {
                packageManager.getPackageInfo(pkg, 0)
                return pkg
            } catch (_: Exception) {
                // Not installed, try next
            }
        }
        return ""
    }

    @Suppress("DEPRECATION")
    internal fun openNativeDspEqualizer(): Boolean {
        val candidates = listOf(
            "com.qf.soundeffect",
            "com.carsyso.soundeffect",
            "com.syu.eq",
            "com.tw.eq",
            "com.microntek.eq",
            "com.ts.eq",
            "com.xyauto.eq",
            "com.android.musicfx"
        )
        for (pkg in candidates) {
            try {
                val launch = packageManager.getLaunchIntentForPackage(pkg)
                if (launch != null) {
                    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(launch)
                    return true
                }
                // OEM head-unit DSP apps often hide their launcher icon; fall back to first exported activity
                val pkgInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    packageManager.getPackageInfo(
                        pkg,
                        PackageManager.PackageInfoFlags.of(PackageManager.GET_ACTIVITIES.toLong())
                    )
                } else {
                    packageManager.getPackageInfo(pkg, PackageManager.GET_ACTIVITIES)
                }
                val targetActivity = pkgInfo.activities?.firstOrNull { act ->
                    act.enabled && (act.exported || act.name.contains("Main", ignoreCase = true) || act.name.contains("Eq", ignoreCase = true))
                } ?: pkgInfo.activities?.firstOrNull { it.enabled }
                if (targetActivity != null) {
                    val explicit = Intent().apply {
                        component = ComponentName(pkg, targetActivity.name)
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    startActivity(explicit)
                    return true
                }
            } catch (_: Exception) {
                // Try next DSP package
            }
        }
        return try {
            val panel = Intent(android.media.audiofx.AudioEffect.ACTION_DISPLAY_AUDIO_EFFECT_CONTROL_PANEL).apply {
                putExtra(android.media.audiofx.AudioEffect.EXTRA_PACKAGE_NAME, packageName)
                putExtra(
                    android.media.audiofx.AudioEffect.EXTRA_CONTENT_TYPE,
                    android.media.audiofx.AudioEffect.CONTENT_TYPE_MUSIC
                )
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(panel)
            true
        } catch (_: Exception) {
            false
        }
    }

    /** Apps of the audio source chosen on the screen; empty for whatever plays now. */
    @Volatile
    internal var mediaSourcePackages: Set<String> = emptySet()

    /** Players of all other apps. Our own internet radio is controlled directly, see [RadioPlaybackService]. */
    internal fun mediaControllers(): List<MediaController> {
        if (!hasMediaListenerAccess()) return emptyList()
        return try {
            val manager = getSystemService(Context.MEDIA_SESSION_SERVICE) as? MediaSessionManager
            manager?.getActiveSessions(ComponentName(this, Sync3MediaListenerService::class.java))
                .orEmpty()
                .filter { it.packageName != packageName }
        } catch (e: Exception) {
            emptyList()
        }
    }

    internal fun getPrimaryMediaController(fromAnyApp: Boolean = false): MediaController? {
        val controllers = mediaControllers()
            .filter { fromAnyApp || mediaSourcePackages.isEmpty() || it.packageName in mediaSourcePackages }
        return controllers.firstOrNull { it.playbackState?.state == PlaybackState.STATE_PLAYING }
            ?: controllers.firstOrNull { it.metadata != null }
            ?: controllers.firstOrNull()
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
        registerConnectedPhoneObserver()
        if (btAndCanbusReceiver != null) return
        val filter = IntentFilter().apply {
            addAction(ACTION_HFP_CLIENT_AG_EVENT)
            addAction(ACTION_HFP_CLIENT_CONN_CHANGED)
            addAction(ACTION_A2DP_SINK_CONN_CHANGED)
            addAction(ACTION_BT_BATTERY_CHANGED)
            addAction(BluetoothDevice.ACTION_ACL_CONNECTED)
            addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED)
            addAction(BluetoothAdapter.ACTION_STATE_CHANGED)
            addAction(CANBUS_ACTION_TEMPERATURE)
            addAction(CANBUS_ACTION_QF_AIR)
            addAction(CANBUS_ACTION_QF_AIR_INFO)
            addAction(CANBUS_ACTION_QF_AC_UPSYNC)
            addAction(CANBUS_ACTION_QF_AC_KEYSTATE)
            addAction(CANBUS_ACTION_QF_AC_POPUP)
            addAction(CANBUS_ACTION_SYU_AIR)
            addAction(CANBUS_ACTION_TW_AIR)
            addAction(CANBUS_ACTION_MTC_AIR)
            addAction(ACTION_VOLUME_CHANGED)
            addAction(ACTION_STREAM_MUTE_CHANGED)
            addAction(ACTION_MASTER_MUTE_CHANGED)
            addAction(ACTION_QF_VOLUME_CHANGED)
            addAction(ACTION_QF_MUTE_EQ)
            addAction(ACTION_QF_CANSET_VOL)
            addAction(ACTION_QF_BT_STATE)
            addAction(ACTION_QF_BT_BATTERY)
            addAction(ACTION_QF_BT_CALL_STATE)
            addAction(ACTION_QF_PHONE_CALL_START)
            addAction(ACTION_QF_PHONE_CALL_END)
            addAction(ACTION_QF_BT_ADAPTER_STATE)
            addAction(TelephonyManager.ACTION_PHONE_STATE_CHANGED)
            addAction(AudioManager.ACTION_SCO_AUDIO_STATE_UPDATED)
            addAction(ACTION_HFP_CLIENT_CALL_CHANGED)
            addAction(ACTION_HFP_CLIENT_AUDIO_STATE_CHANGED)
            addAction(Intent.ACTION_SCREEN_OFF)
            addAction(Intent.ACTION_SCREEN_ON)
            addAction("com.qf.action.ACC_OFF")
            addAction("com.qf.action.ACC_ON")
            addAction("com.qf.action.READY_GO_SLEEP")
            addAction("com.qf.action.SCREEN_OFF")
            addAction("com.qf.action.SCREEN_ON")
            addAction("com.qf.action.WAKEUP")
            addAction("com.qf.action.WAKEUP_BY_APP")
        }

        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                val action = intent?.action ?: return
                val isVolumeAction =
                    action == ACTION_VOLUME_CHANGED ||
                    action == ACTION_STREAM_MUTE_CHANGED ||
                    action == ACTION_MASTER_MUTE_CHANGED ||
                    action == ACTION_QF_VOLUME_CHANGED ||
                    action == ACTION_QF_MUTE_EQ ||
                    action == ACTION_QF_CANSET_VOL
                if (!diagnosticSnifferActive && !isVolumeAction) {
                    recordDiagnosticIntent("CORE", intent)
                }
                when (action) {
                    Intent.ACTION_SCREEN_OFF,
                    "com.qf.action.ACC_OFF",
                    "com.qf.action.READY_GO_SLEEP",
                    "com.qf.action.SCREEN_OFF" -> {
                        lastScreenOffMs = System.currentTimeMillis()
                        RadioPlaybackService.onCarOff()
                    }
                    Intent.ACTION_SCREEN_ON,
                    "com.qf.action.ACC_ON",
                    "com.qf.action.SCREEN_ON",
                    "com.qf.action.WAKEUP",
                    "com.qf.action.WAKEUP_BY_APP" -> {
                        val nowMs = System.currentTimeMillis()
                        val sleptMs = if (lastScreenOffMs > 0L) nowMs - lastScreenOffMs else 60_000L
                        val sinceLastRun = nowMs - lastAutoStartRunMs
                        if (autoStartEnabled && sleptMs >= 12_000L && sinceLastRun >= 45_000L) {
                            runAutoStartSequence(trigger = "WAKE:$action", forceManual = false)
                        }
                        dispatchToWeb("sync3-android-wake", "{}")
                    }
                    ACTION_QF_VOLUME_CHANGED,
                    ACTION_QF_CANSET_VOL -> {
                        val extras = intent.extras
                        val rawVol = extras?.let {
                            extractFirstExtra(
                                it,
                                arrayOf("EXTRA_VOLUME_VALUE", "volume", "value", "vol", "level")
                            )
                        }
                        val parsedVol = when (rawVol) {
                            is Number -> rawVol.toInt()
                            is String -> rawVol.trim().toIntOrNull()
                            else -> null
                        }
                        val rawMute = extras?.let {
                            extractFirstExtra(it, arrayOf("isMute", "mute", "EXTRA_VOLUME_MUTE", "muted"))
                        }
                        if (rawMute is Boolean) {
                            qfVolumeMuted = rawMute
                        } else if (rawMute is Number) {
                            qfVolumeMuted = rawMute.toInt() != 0
                        }
                        if (parsedVol != null && parsedVol >= 0 && !(parsedVol == 0 && isEchoOfMute())) {
                            qfVolumeMax = maxOf(qfVolumeMax, parsedVol)
                            val changed = parsedVol != qfVolumeValue
                            qfVolumeValue = parsedVol
                            // Turning the knob unmutes, a repeated value does not
                            if (changed && parsedVol > 0 && rawMute == null) {
                                qfVolumeMuted = false
                            }
                            val fromExternal = System.currentTimeMillis() - lastAppVolumeWriteMs > 400L
                            syncSystemVolumeToWeb(
                                showOverlay = fromExternal && !useSystemVolumeUi,
                                force = true
                            )
                        }
                    }
                    ACTION_QF_MUTE_EQ -> {
                        val extras = intent.extras
                        val rawMute = extras?.let {
                            extractFirstExtra(it, arrayOf("extra_mute_status", "isMute", "mute", "muted", "state", "value"))
                        }
                        val isMuted = when (rawMute) {
                            is Boolean -> rawMute
                            is Number -> rawMute.toInt() != 0
                            is String -> rawMute.equals("true", ignoreCase = true) || rawMute == "1"
                            else -> !qfVolumeMuted
                        }
                        qfVolumeMuted = isMuted && !isEchoOfMute()
                        val fromExternal = System.currentTimeMillis() - lastAppVolumeWriteMs > 400L
                        syncSystemVolumeToWeb(
                            showOverlay = fromExternal && !useSystemVolumeUi,
                            force = true
                        )
                    }
                    ACTION_QF_PHONE_CALL_START -> {
                        if (autoSwitchCallToSpeaker) {
                            maybeAutoSwitchCallToSpeaker("QF_PHONE_CALL_START")
                        }
                    }
                    ACTION_QF_PHONE_CALL_END -> notifyWebCallEnded()
                    ACTION_QF_BT_CALL_STATE -> {
                        handleQfCallState(intent.extras)
                        if (autoSwitchCallToSpeaker) {
                            val extras = intent.extras
                            val stateRaw = extras?.let {
                                extractFirstExtra(
                                    it,
                                    arrayOf("state", "callState", "call_state", "status", "hfpState", "value")
                                )
                            }
                            val stateStr = stateRaw?.toString()?.uppercase(Locale.ROOT).orEmpty()
                            val stateInt = (stateRaw as? Number)?.toInt() ?: stateStr.toIntOrNull()
                            val isActiveCall =
                                stateStr.contains("ACTIVE") ||
                                stateStr.contains("TALK") ||
                                stateStr.contains("OFFHOOK") ||
                                stateStr.contains("CONNECTED") ||
                                (stateInt != null && stateInt in 2..6)
                            if (isActiveCall) {
                                maybeAutoSwitchCallToSpeaker("QF_BT_CALL_STATE:$stateStr")
                            }
                        }
                    }
                    ACTION_QF_BT_BATTERY,
                    ACTION_QF_BT_STATE,
                    ACTION_QF_BT_ADAPTER_STATE -> {
                        handleQfBluetoothBroadcast(intent)
                    }
                    TelephonyManager.ACTION_PHONE_STATE_CHANGED -> {
                        val callState = intent.getStringExtra(TelephonyManager.EXTRA_STATE)
                        if (callState == TelephonyManager.EXTRA_STATE_RINGING) {
                            @Suppress("DEPRECATION")
                            onCallRinging(
                                intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER),
                                overBluetooth = false
                            )
                        } else if (callState == TelephonyManager.EXTRA_STATE_OFFHOOK) {
                            onCallActive()
                        }
                        if (callState == TelephonyManager.EXTRA_STATE_OFFHOOK && autoSwitchCallToSpeaker) {
                            maybeAutoSwitchCallToSpeaker("PHONE_STATE_OFFHOOK")
                        } else if (callState == TelephonyManager.EXTRA_STATE_IDLE) {
                            notifyWebCallEnded()
                        }
                    }
                    AudioManager.ACTION_SCO_AUDIO_STATE_UPDATED -> {
                        val scoState = intent.getIntExtra(
                            AudioManager.EXTRA_SCO_AUDIO_STATE,
                            AudioManager.SCO_AUDIO_STATE_DISCONNECTED
                        )
                        if (scoState == AudioManager.SCO_AUDIO_STATE_CONNECTED && autoSwitchCallToSpeaker) {
                            maybeAutoSwitchCallToSpeaker("SCO_CONNECTED")
                        }
                    }
                    ACTION_HFP_CLIENT_AUDIO_STATE_CHANGED -> {
                        val audioState = intent.getIntExtra(BluetoothProfile.EXTRA_STATE, 0)
                        // STATE_AUDIO_CONNECTED == 2 in BluetoothHeadsetClient
                        if (audioState == 2 && autoSwitchCallToSpeaker) {
                            maybeAutoSwitchCallToSpeaker("HFP_AUDIO_CONNECTED")
                        }
                    }
                    ACTION_HFP_CLIENT_CALL_CHANGED -> {
                        try {
                            val callObj = intent.extras?.get("android.bluetooth.headsetclient.extra.CALL")
                            val stateVal = callObj?.javaClass?.getMethod("getState")?.invoke(callObj) as? Int
                            // BluetoothHeadsetClientCall: CALL_STATE_ACTIVE == 0, INCOMING == 4, TERMINATED == 7
                            if (stateVal == 4) {
                                val number = callObj.javaClass.getMethod("getNumber").invoke(callObj) as? String
                                onCallRinging(number, overBluetooth = true)
                            } else if (stateVal == 0) {
                                onCallActive()
                            }
                            if (stateVal == 0 && autoSwitchCallToSpeaker) {
                                maybeAutoSwitchCallToSpeaker("HFP_CALL_ACTIVE")
                            } else if (stateVal == 7) {
                                notifyWebCallEnded()
                            }
                        } catch (_: Exception) {
                            // Ignore reflection error
                        }
                    }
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
                            btCoarseBatteryMacs.remove(mac)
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
                    BluetoothAdapter.ACTION_STATE_CHANGED -> {
                        val state = intent.getIntExtra(BluetoothAdapter.EXTRA_STATE, BluetoothAdapter.ERROR)
                        if (state == BluetoothAdapter.STATE_OFF) {
                            // The devices do not report that they are gone
                            btConnectedMacs.clear()
                            btDeviceSignalMap.clear()
                            btDeviceBatteryMap.clear()
                        }
                        if (state == BluetoothAdapter.STATE_OFF || state == BluetoothAdapter.STATE_ON) {
                            notifyWebPhoneDataUpdated()
                        }
                    }
                    CANBUS_ACTION_TEMPERATURE,
                    CANBUS_ACTION_QF_AIR,
                    CANBUS_ACTION_QF_AIR_INFO,
                    CANBUS_ACTION_QF_AC_UPSYNC,
                    CANBUS_ACTION_QF_AC_KEYSTATE,
                    CANBUS_ACTION_QF_AC_POPUP,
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

    @SuppressLint("MissingPermission")
    private fun handleQfBluetoothBroadcast(intent: Intent) {
        val extras = intent.extras ?: return
        try {
            var targetMac = extractFirstExtra(
                extras,
                arrayOf("mac", "address", "bt_mac", "deviceAddress", "HFP_CONNECT_MAC", "remote_mac")
            )?.toString()?.trim().orEmpty()

            if (targetMac.isEmpty() && hasBluetoothConnectPermission()) {
                val mgr = getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
                targetMac = mgr?.adapter?.bondedDevices?.firstOrNull()?.address.orEmpty()
            }
            if (targetMac.isEmpty()) return

            var updated = false
            val battRaw = extractFirstExtra(
                extras,
                arrayOf("battery", "batteryLevel", "level", "btBattery", "value", "EXTRA_BATTERY")
            )
            val battInt = (battRaw as? Number)?.toInt() ?: battRaw?.toString()?.toIntOrNull()
            if (battInt != null && intent.action == ACTION_QF_BT_BATTERY) {
                val pct = normalizeHfpBattery(battInt)
                if (pct in 0..100) {
                    rememberHfpBattery(targetMac, battInt, pct)
                    btConnectedMacs.add(targetMac)
                    updated = true
                }
            }

            val sigRaw = extractFirstExtra(
                extras,
                arrayOf("signal", "signalStrength", "currentSignalStrength", "rssi")
            )
            val sigInt = (sigRaw as? Number)?.toInt() ?: sigRaw?.toString()?.toIntOrNull()
            if (sigInt != null) {
                val bars = normalizeHfpSignal(sigInt)
                if (bars in 0..4) {
                    btDeviceSignalMap[targetMac] = bars
                    updated = true
                }
            }

            if (intent.action == ACTION_QF_BT_STATE) {
                // QF001 sends e.g. state=5, value=false: the number says what changed, not whether it is on
                @Suppress("DEPRECATION")
                val stateRaw = extras.get("value") as? Boolean ?: extractFirstExtra(
                    extras,
                    arrayOf("state", "status", "btState", "hfpState", "connected", "value")
                )
                val stateStr = stateRaw?.toString()?.uppercase(Locale.ROOT).orEmpty()
                val isConn = when (stateRaw) {
                    is Boolean -> stateRaw
                    is Number -> stateRaw.toInt() >= 1
                    else -> stateStr.contains("CONNECTED") || stateStr == "1" || stateStr == "TRUE"
                }
                val isDisconn = when (stateRaw) {
                    is Boolean -> !stateRaw
                    is Number -> stateRaw.toInt() == 0
                    else -> stateStr.contains("DISCONNECT") || stateStr == "0" || stateStr == "FALSE"
                }
                if (isConn && !isDisconn) {
                    btConnectedMacs.add(targetMac)
                    updated = true
                } else if (isDisconn) {
                    btConnectedMacs.remove(targetMac)
                    updated = true
                }
            }

            if (updated) {
                notifyWebPhoneDataUpdated()
            }
        } catch (_: Exception) {
            // Ignore malformed vendor BT intent
        }
    }

    private fun getQfApkClassLoader(packageName: String): ClassLoader? {
        return try {
            val appInfo = packageManager.getApplicationInfo(packageName, 0)
            val src = appInfo.sourceDir
            if (src.isNullOrBlank()) null else PathClassLoader(src, classLoader)
        } catch (_: Exception) {
            null
        }
    }

    private fun getSystemBinder(serviceName: String): IBinder? {
        return try {
            val sm = Class.forName("android.os.ServiceManager")
            val m = sm.getMethod("getService", String::class.java)
            m.invoke(null, serviceName) as? IBinder
        } catch (_: Exception) {
            null
        }
    }

    private fun tryInvokeVoiceTransferOnProxy(
        proxyObj: Any,
        label: String,
        actionsTaken: MutableList<String>
    ): Boolean {
        val voiceRegex = Regex(
            "(switchVoice|transferVoice|voiceTransfer|voiceChannel|switchAudio|phoneVoice|hfpVoice|transferAudio|setVoice|changeVoice|toPhone)",
            RegexOption.IGNORE_CASE
        )
        var calledAny = false
        try {
            for (method in proxyObj.javaClass.methods) {
                val name = method.name
                if (!voiceRegex.containsMatchIn(name)) continue
                val params = method.parameterTypes
                if (params.isEmpty()) {
                    try {
                        val res = method.invoke(proxyObj)
                        actionsTaken.add("$label.$name()=$res")
                        calledAny = true
                    } catch (e: Exception) {
                        actionsTaken.add("$label.$name()=ERR:${e.cause?.javaClass?.simpleName ?: e.javaClass.simpleName}")
                    }
                } else if (params.size == 1 && (params[0] == Boolean::class.javaPrimitiveType || params[0] == Boolean::class.javaObjectType)) {
                    try {
                        val res = method.invoke(proxyObj, true)
                        actionsTaken.add("$label.$name(true)=$res")
                        calledAny = true
                    } catch (_: Exception) {}
                } else if (params.size == 1 && (params[0] == Int::class.javaPrimitiveType || params[0] == Int::class.javaObjectType)) {
                    try {
                        // In QF_Bluetooth, phone voice channel is commonly 0 or 1 (toggle/phone)
                        val res = method.invoke(proxyObj, 1)
                        actionsTaken.add("$label.$name(1)=$res")
                        calledAny = true
                    } catch (_: Exception) {}
                }
            }
        } catch (_: Exception) {}
        return calledAny
    }

    private fun tryQfBluetoothBinderVoiceTransfer(actionsTaken: MutableList<String>) {
        val btCl = getQfApkClassLoader("com.qf.bluetooth") ?: return
        try {
            // 1. Direct bluetooth_server (com.qf.bluetoothsdk.aidl.BluetoothBinder)
            val btBinder = getSystemBinder("bluetooth_server")
            if (btBinder != null) {
                try {
                    val stubCls = btCl.loadClass("com.qf.bluetoothsdk.aidl.BluetoothBinder\$Stub")
                    val asIf = stubCls.getMethod("asInterface", IBinder::class.java)
                    val proxy = asIf.invoke(null, btBinder)
                    if (proxy != null) {
                        val invoked = tryInvokeVoiceTransferOnProxy(proxy, "bluetooth_server", actionsTaken)
                        if (!invoked) {
                            actionsTaken.add("bluetooth_server(connected,no-match)")
                        }
                    }
                } catch (e: Exception) {
                    actionsTaken.add("bluetooth_server:ERR:${e.javaClass.simpleName}")
                }
            }

            // 2. btBinderPool (com.qf.btsdk.IBTBinderPool) -> query sub-binders
            val poolBinder = getSystemBinder("btBinderPool")
            if (poolBinder != null) {
                try {
                    val poolStub = btCl.loadClass("com.qf.btsdk.IBTBinderPool\$Stub")
                    val poolProxy = poolStub.getMethod("asInterface", IBinder::class.java).invoke(null, poolBinder)
                    if (poolProxy != null) {
                        tryInvokeVoiceTransferOnProxy(poolProxy, "btBinderPool", actionsTaken)
                        val queryMethod = poolProxy.javaClass.methods.firstOrNull {
                            it.name.contains("query", ignoreCase = true) && it.parameterTypes.size == 1 &&
                                (it.parameterTypes[0] == Int::class.javaPrimitiveType || it.parameterTypes[0] == Int::class.javaObjectType)
                        }
                        if (queryMethod != null) {
                            for (code in 0..8) {
                                try {
                                    val sub = queryMethod.invoke(poolProxy, code) as? IBinder ?: continue
                                    val desc = sub.interfaceDescriptor ?: continue
                                    val subStub = btCl.loadClass("$desc\$Stub")
                                    val subProxy = subStub.getMethod("asInterface", IBinder::class.java).invoke(null, sub)
                                    if (subProxy != null) {
                                        tryInvokeVoiceTransferOnProxy(subProxy, "pool[$code:$desc]", actionsTaken)
                                    }
                                } catch (_: Exception) {}
                            }
                        }
                    }
                } catch (e: Exception) {
                    actionsTaken.add("btBinderPool:ERR:${e.javaClass.simpleName}")
                }
            }
        } catch (_: Exception) {}
    }

    @Suppress("DEPRECATION")
    private fun introspectQfBinderMethods(): String {
        val sb = StringBuilder()
        val classLoaders = listOfNotNull(
            classLoader,
            getQfApkClassLoader("com.qf.bluetooth"),
            getQfApkClassLoader("com.qf.framework"),
            getQfApkClassLoader("com.qf.vehicle"),
            getQfApkClassLoader("com.qf.carsettings")
        )

        fun loadStubClass(className: String): Class<*>? {
            for (cl in classLoaders) {
                try {
                    return cl.loadClass(className)
                } catch (_: Exception) {}
            }
            return null
        }

        val serviceNames = linkedSetOf(
            "bluetooth_server",
            "btBinderPool",
            "util_service",
            "mcu_service",
            "can_service",
            "canbus_service",
            "vehicle_service",
            "car_service",
            "misc_service"
        )
        // Dynamically discover any extra QF/MCU/CAN/Vehicle/BT system Binder services from `service list`
        try {
            val proc = Runtime.getRuntime().exec(arrayOf("service", "list"))
            val svcRegex = Regex("(qf|mcu|can|vehicle|car|bt|bluetooth|misc)", RegexOption.IGNORE_CASE)
            BufferedReader(InputStreamReader(proc.inputStream)).use { br ->
                var line = br.readLine()
                while (line != null && serviceNames.size < 28) {
                    val m = Regex("^\\d+\\s+([^:]+):\\s*\\[(.*)\\]$").find(line.trim())
                    if (m != null) {
                        val sName = m.groupValues[1].trim()
                        val sDesc = m.groupValues[2].trim()
                        if (
                            svcRegex.containsMatchIn(sName) ||
                            sDesc.contains("qf", ignoreCase = true) ||
                            sDesc.contains("can", ignoreCase = true) ||
                            sDesc.contains("mcu", ignoreCase = true) ||
                            sDesc.contains("vehicle", ignoreCase = true)
                        ) {
                            serviceNames.add(sName)
                        }
                    }
                    line = br.readLine()
                }
            }
        } catch (_: Exception) {}

        for (svcName in serviceNames) {
            try {
                val binder = getSystemBinder(svcName) ?: continue
                val desc = binder.interfaceDescriptor ?: "null"
                val stubCls = if (desc != "null" && desc.isNotBlank()) {
                    loadStubClass("$desc\$Stub")
                } else {
                    null
                }
                val proxy = stubCls?.getMethod("asInterface", IBinder::class.java)?.invoke(null, binder)
                if (proxy != null) {
                    val ownMethods = proxy.javaClass.declaredMethods
                        .map { m -> "${m.name}(${m.parameterTypes.joinToString(",") { it.simpleName }})" }
                        .filter { !it.startsWith("asBinder") && !it.startsWith("getInterfaceDescriptor") }
                        .sorted()
                    sb.appendLine("  $svcName [$desc] (${ownMethods.size}): ${ownMethods.take(65).joinToString(", ")}")
                    // What the service would tell a listener, e.g. the signal of the phone; names only
                    proxy.javaClass.declaredMethods.flatMap { it.parameterTypes.toList() }
                        .filter { it.isInterface && it.name.contains("qf") }.distinct()
                        .forEach { type ->
                            val tells = type.declaredMethods.map { m ->
                                "${m.name}(${m.parameterTypes.joinToString(",") { it.simpleName }})"
                            }
                            sb.appendLine("    tells ${type.simpleName}: ${tells.sorted().joinToString(", ")}")
                        }
                    if (svcName == "btBinderPool") {
                        val qm = proxy.javaClass.methods.firstOrNull {
                            it.name.contains("query", ignoreCase = true) && it.parameterTypes.size == 1 &&
                                (it.parameterTypes[0] == Int::class.javaPrimitiveType || it.parameterTypes[0] == Int::class.javaObjectType)
                        }
                        if (qm != null) {
                            for (code in 0..10) {
                                try {
                                    val sub = qm.invoke(proxy, code) as? IBinder ?: continue
                                    val subDesc = sub.interfaceDescriptor ?: continue
                                    val subStub = loadStubClass("$subDesc\$Stub") ?: continue
                                    val subProxy = subStub.getMethod("asInterface", IBinder::class.java).invoke(null, sub)
                                    val subMethods = subProxy?.javaClass?.declaredMethods
                                        ?.map { m -> "${m.name}(${m.parameterTypes.joinToString(",") { it.simpleName }})" }
                                        ?.filter { !it.startsWith("asBinder") && !it.startsWith("getInterfaceDescriptor") }
                                        ?.sorted() ?: emptyList()
                                    sb.appendLine("    pool[$code] $subDesc (${subMethods.size}): ${subMethods.take(45).joinToString(", ")}")
                                } catch (_: Exception) {}
                            }
                        }
                    }
                } else {
                    sb.appendLine("  $svcName [$desc]: binder=OK, stub=${stubCls != null}")
                }
            } catch (e: Exception) {
                sb.appendLine("  $svcName: ERR ${e.javaClass.simpleName}: ${e.message}")
            }
        }

        // Also list exported ContentProviders in QF001 vehicle/framework packages (often used to share live CAN/AC state)
        val providerPkgs = listOf("com.qf.vehicle", "com.qf.framework", "com.qf.bluetooth", "com.qf.carsettings")
        val foundProviders = mutableListOf<String>()
        for (pkg in providerPkgs) {
            try {
                val pInfo = packageManager.getPackageInfo(pkg, PackageManager.GET_PROVIDERS)
                pInfo.providers?.forEach { prov ->
                    foundProviders.add("$pkg:${prov.authority ?: prov.name}(exp=${prov.exported})")
                }
            } catch (_: Exception) {}
        }
        if (foundProviders.isNotEmpty()) {
            sb.appendLine("  QF_PROVIDERS: ${foundProviders.joinToString(", ")}")
        }
        return sb.toString()
    }

    private fun maybeAutoSwitchCallToSpeaker(reason: String) {
        val nowMs = System.currentTimeMillis()
        if (nowMs - lastAutoSpeakerSwitchMs < 2500L) return
        lastAutoSpeakerSwitchMs = nowMs
        transferCallAudioToPhoneSpeaker(reason = "AUTO:$reason", scheduleRetry = true)
    }

    /** Vendor broadcast; only textual states are understood, because the numeric codes are not documented. */
    private fun handleQfCallState(extras: Bundle?) {
        if (extras == null) return
        val state = extractFirstExtra(
            extras,
            arrayOf("state", "callState", "call_state", "status", "hfpState", "value")
        )?.toString()?.uppercase(Locale.ROOT) ?: return
        if (state.contains("INCOMING") || state.contains("RINGING")) {
            onCallRinging(
                extractFirstExtra(extras, arrayOf("number", "phoneNumber", "phone", "callNumber"))?.toString(),
                extractFirstExtra(extras, arrayOf("name", "contactName", "callName"))?.toString(),
                overBluetooth = true
            )
        }
    }

    /** Answers the ringing call. False means Android refused and the driver must use the phone app. */
    internal fun answerRingingCall(): Boolean =
        if (ringingOverBluetooth) {
            invokeOnRingingBluetoothCall("acceptCall", 0) || acceptTelecomCall()
        } else {
            acceptTelecomCall() || invokeOnRingingBluetoothCall("acceptCall", 0)
        }

    internal fun rejectRingingCall(): Boolean {
        if (ringingOverBluetooth && invokeOnRingingBluetoothCall("rejectCall")) return true
        return endTelecomCall() || invokeOnRingingBluetoothCall("rejectCall")
    }

    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    private fun acceptTelecomCall(): Boolean {
        if (
            Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
            !hasPermission(Manifest.permission.ANSWER_PHONE_CALLS)
        ) return false
        return try {
            val telecom = getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
            // acceptRingingCall() reports nothing back, so first make sure Android knows this call
            if (telecom == null || !telecom.isInCall) return false
            telecom.acceptRingingCall()
            true
        } catch (_: Exception) {
            false
        }
    }

    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    private fun endTelecomCall(): Boolean {
        if (
            Build.VERSION.SDK_INT < Build.VERSION_CODES.P ||
            !hasPermission(Manifest.permission.ANSWER_PHONE_CALLS)
        ) return false
        return try {
            (getSystemService(Context.TELECOM_SERVICE) as? TelecomManager)?.endCall() == true
        } catch (_: Exception) {
            false
        }
    }

    private fun isPhoneConnected(): Boolean =
        !connectedPhoneFromVendor().isNullOrEmpty() || connectedToHeadsetClient().isNotEmpty()

    @SuppressLint("MissingPermission")
    private fun connectedToHeadsetClient(): List<BluetoothDevice> = try {
        if (hasBluetoothConnectPermission()) hfpClientProxy?.connectedDevices.orEmpty() else emptyList()
    } catch (_: Exception) {
        emptyList()
    }

    /** Hidden BluetoothHeadsetClient API: dial(device, number) returns the new call */
    private fun dialOnBluetoothPhone(number: String): Boolean {
        val proxy = hfpClientProxy ?: return false
        val phone = connectedToHeadsetClient().firstOrNull() ?: return false
        return try {
            val call = proxy.javaClass.getMethod("dial", BluetoothDevice::class.java, String::class.java)
                .invoke(proxy, phone, number)
            call != null && call != false
        } catch (_: Exception) {
            false
        }
    }

    private fun onPhoneMessage(name: String) {
        if (name != "onHandUp" && name != "onCallCancel" && name != "onCallFail") return
        dialedOverBluetooth = false
        notifyWebCallEnded()
    }

    /** Hidden BluetoothHeadsetClient calls: acceptCall(device, flag) and rejectCall(device). */
    @SuppressLint("MissingPermission")
    private fun invokeOnRingingBluetoothCall(method: String, vararg args: Any): Boolean {
        val proxy = hfpClientProxy ?: return false
        if (!hasBluetoothConnectPermission()) return false
        return try {
            val getCalls = proxy.javaClass.getMethod("getCurrentCalls", BluetoothDevice::class.java)
            val target = proxy.javaClass.methods.first {
                it.name == method && it.parameterTypes.size == args.size + 1
            }
            proxy.connectedDevices
                .filter { dev -> (getCalls.invoke(proxy, dev) as? List<*>)?.isNotEmpty() == true }
                .any { dev -> target.invoke(proxy, dev, *args) == true }
        } catch (_: Exception) {
            false
        }
    }

    /** Hangs up the current call. False means Android refused and the driver must use the phone app. */
    @SuppressLint("MissingPermission")
    internal fun endActiveCall(): Boolean {
        if (endTelecomCall()) return true
        if (!connectedPhoneFromVendor().isNullOrEmpty()) {
            // Nobody has answered yet, or the call is on: the head unit knows which
            val canceled = dialedOverBluetooth && phoneListener.call("dialCancel")
            if (phoneListener.call("hangUp") || canceled) return true
        }

        // Call on a phone paired over Bluetooth: hidden BluetoothHeadsetClient API, null = current call
        val proxy = hfpClientProxy ?: return false
        if (!hasBluetoothConnectPermission()) return false
        return try {
            val getCalls = proxy.javaClass.getMethod("getCurrentCalls", BluetoothDevice::class.java)
            val terminate = proxy.javaClass.methods.first {
                it.name == "terminateCall" && it.parameterTypes.size == 2
            }
            proxy.connectedDevices
                .filter { dev -> (getCalls.invoke(proxy, dev) as? List<*>)?.isNotEmpty() == true }
                .map { dev -> terminate.invoke(proxy, dev, null) == true }
                .any { it }
        } catch (_: Exception) {
            false
        }
    }

    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    internal fun transferCallAudioToPhoneSpeaker(
        reason: String = "MANUAL",
        scheduleRetry: Boolean = false
    ): Boolean {
        val actionsTaken = mutableListOf<String>()
        try {
            val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
            if (audio != null) {
                try {
                    audio.stopBluetoothSco()
                    audio.isBluetoothScoOn = false
                    audio.isSpeakerphoneOn = true
                    actionsTaken.add("AudioManager(sco=off,spk=on)")
                } catch (_: Exception) {}

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    try {
                        audio.clearCommunicationDevice()
                        val speaker = audio.availableCommunicationDevices.firstOrNull {
                            it.type == android.media.AudioDeviceInfo.TYPE_BUILTIN_SPEAKER
                        }
                        if (speaker != null) {
                            audio.setCommunicationDevice(speaker)
                            actionsTaken.add("CommDev=SPEAKER")
                        }
                    } catch (_: Exception) {}
                }
            }

            // Standard Android HFP Client profile (disconnect car mic/SCO -> transfer audio to phone)
            val proxy = hfpClientProxy
            if (proxy != null && hasBluetoothConnectPermission()) {
                try {
                    val disconnectAudioMethod = proxy.javaClass.getMethod(
                        "disconnectAudio",
                        BluetoothDevice::class.java
                    )
                    val connected = proxy.connectedDevices ?: emptyList()
                    for (dev in connected) {
                        val res = disconnectAudioMethod.invoke(proxy, dev)
                        actionsTaken.add("HFP.disconnectAudio(${dev.name ?: dev.address})=$res")
                    }
                } catch (_: Exception) {}
            }

            // QF001 / ROCO K706 native BluetoothBinder / IBTBinderPool voice transfer (HFP_VOICE_AT_MHU -> HFP_VOICE_AT_PHONE)
            tryQfBluetoothBinderVoiceTransfer(actionsTaken)

            // Best-effort vendor broadcasts for QF001 / ROCO K706 / GOCSDK BT stacks
            val vendorTransferActions = listOf(
                "com.qf.bluetooth.action.SWITCH_VOICE",
                "com.qf.bt.action.SWITCH_AUDIO",
                "com.goodocom.gocsdk.action.PHONE_TRANSFER"
            )
            for (act in vendorTransferActions) {
                try {
                    sendBroadcast(Intent(act))
                } catch (_: Exception) {}
            }
            actionsTaken.add("VendorBroadcasts")
        } catch (_: Exception) {}

        val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
        appendDiagnosticLine("[$ts] [CALL_AUDIO] $reason -> ${actionsTaken.joinToString(", ")}")

        if (scheduleRetry) {
            Handler(Looper.getMainLooper()).postDelayed({
                if (autoSwitchCallToSpeaker) {
                    transferCallAudioToPhoneSpeaker(reason = "$reason:RETRY", scheduleRetry = false)
                }
            }, 650L)
        }
        return actionsTaken.isNotEmpty()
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

    private fun rememberHfpBattery(mac: String, raw: Int, percent: Int) {
        btDeviceBatteryMap[mac] = percent
        if (raw in 0..5) btCoarseBatteryMacs.add(mac) else btCoarseBatteryMacs.remove(mac)
    }

    internal fun isBatteryCoarse(mac: String): Boolean = btCoarseBatteryMacs.contains(mac)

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
                    rememberHfpBattery(mac, rawBatt, pct)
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

    /** QF001 units keep the connected phone's name here, empty without one. Null on other units. */
    private fun connectedPhoneFromVendor(): String? = try {
        Settings.Global.getString(contentResolver, SETTING_QF_CONNECTED_PHONE)?.trim()
    } catch (_: Exception) {
        null
    }

    private fun registerConnectedPhoneObserver() {
        if (connectedPhoneObserver != null) return
        val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) = notifyWebPhoneDataUpdated()
        }
        try {
            contentResolver.registerContentObserver(
                Settings.Global.getUriFor(SETTING_QF_CONNECTED_PHONE), false, observer
            )
            connectedPhoneObserver = observer
        } catch (_: Exception) {
            // The regular refresh still notices the change
        }
    }

    @SuppressLint("MissingPermission")
    internal fun isDeviceConnectedCompat(device: BluetoothDevice, adapter: BluetoothAdapter): Boolean {
        if (isDeviceConnectedViaProxy(hfpClientProxy, device) || isDeviceConnectedViaProxy(a2dpSinkProxy, device)) {
            device.address?.let { btConnectedMacs.add(it) }
            return true
        }
        val mac = device.address
        val vendorPhone = connectedPhoneFromVendor()
        if (vendorPhone != null) {
            val connected = vendorPhone.isNotEmpty() &&
                (vendorPhone.equals(device.name?.trim(), ignoreCase = true) || adapter.bondedDevices?.size == 1)
            if (!connected && !mac.isNullOrBlank()) {
                btConnectedMacs.remove(mac)
                btDeviceBatteryMap.remove(mac)
                btDeviceSignalMap.remove(mac)
            }
            return connected
        }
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
                if (!mac.isNullOrBlank()) {
                    btDeviceBatteryMap[mac] = level
                    btCoarseBatteryMacs.remove(mac)
                }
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

    /** People share these logs, so they must not carry anyone's number or device address */
    private fun hideAddresses(text: String): String = MAC_ADDRESS.replace(text, "$1:…:$2")

    private fun appendDiagnosticLine(rawLine: String) {
        val line = hideAddresses(rawLine)
        diagnosticLog.add(line)
        // Data from the car can come many times a second; the page also asks on its own
        val now = System.currentTimeMillis()
        if (now - lastDiagnosticNoticeMs < 500L) return
        lastDiagnosticNoticeMs = now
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
            val text = formatExtraValue(v)
            val shown = if (key.contains("number", ignoreCase = true) && text.count(Char::isDigit) >= 6) {
                "…" + text.takeLast(2)
            } else {
                text
            }
            "$key=$shown"
        }
    }

    private fun recordDiagnosticIntent(source: String, intent: Intent) {
        val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
        val action = intent.action ?: "(null-action)"
        val extrasStr = formatBundleSummary(intent.extras)
        appendDiagnosticLine("[$ts] [$source] $action | $extrasStr")
    }

    private fun querySettingsMap(filteredOnly: Boolean): Map<String, String> {
        val out = linkedMapOf<String, String>()
        val keyRegex = Regex(
            "(can|car|air|temp|hvac|climate|fan|wind|ac_|_ac|bt|bluetooth|qf|syu|fyt|tw_|mcu|goc|ford|focus|sync|volume|mute|call)",
            RegexOption.IGNORE_CASE
        )
        val tables = listOf(
            "sys" to Settings.System.CONTENT_URI,
            "glb" to Settings.Global.CONTENT_URI,
            "sec" to Settings.Secure.CONTENT_URI
        )
        for ((prefix, uri) in tables) {
            try {
                contentResolver.query(uri, arrayOf("name", "value"), null, null, null)?.use { cursor ->
                    val nameIdx = cursor.getColumnIndex("name")
                    val valIdx = cursor.getColumnIndex("value")
                    if (nameIdx >= 0 && valIdx >= 0) {
                        while (cursor.moveToNext()) {
                            val key = cursor.getString(nameIdx) ?: continue
                            if (!filteredOnly || keyRegex.containsMatchIn(key)) {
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

    private fun readAudioManagerSnapshot(): String {
        return try {
            val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return ""
            @Suppress("DEPRECATION")
            val sco = audio.isBluetoothScoOn
            @Suppress("DEPRECATION")
            val spk = audio.isSpeakerphoneOn
            val mode = audio.mode
            val music = audio.getStreamVolume(AudioManager.STREAM_MUSIC)
            val call = audio.getStreamVolume(AudioManager.STREAM_VOICE_CALL)
            val btSco = try {
                audio.getStreamVolume(6) // STREAM_BLUETOOTH_SCO
            } catch (_: Exception) {
                -1
            }
            "mode=$mode,sco=$sco,spk=$spk,music=$music,call=$call,btSco=$btSco"
        } catch (_: Exception) {
            ""
        }
    }

    private fun readGetpropMap(): Map<String, String> {
        val out = linkedMapOf<String, String>()
        try {
            val proc = Runtime.getRuntime().exec(arrayOf("getprop"))
            BufferedReader(InputStreamReader(proc.inputStream)).use { br ->
                var line = br.readLine()
                while (line != null) {
                    val split = line.indexOf("]: [")
                    if (split > 0) out[line.substring(1, split)] = line.substring(split + 4).trimEnd().removeSuffix("]").take(100)
                    line = br.readLine()
                }
            }
        } catch (_: Exception) {}
        return out
    }

    private fun rememberDiscoveredActions(scan: VendorApkScan) {
        for (act in scan.actions) {
            if (discoveredDiagnosticActions.size >= 400) return
            // Filter out obvious class names / resource paths that aren't broadcast actions
            if (!act.contains('$') && !act.endsWith(".java") && !act.endsWith(".kt")) {
                discoveredDiagnosticActions.add(act)
            }
        }
    }

    @Synchronized
    private fun registerDiagnosticReceiver() {
        unregisterDiagnosticReceiver()
        if (!diagnosticSnifferActive) return
        val filter = IntentFilter()
        val allActions = linkedSetOf<String>()
        allActions.addAll(DIAGNOSTIC_BROADCAST_ACTIONS)
        allActions.add(TelephonyManager.ACTION_PHONE_STATE_CHANGED)
        allActions.add(AudioManager.ACTION_SCO_AUDIO_STATE_UPDATED)
        allActions.add(ACTION_HFP_CLIENT_CALL_CHANGED)
        allActions.add(ACTION_VOLUME_CHANGED)
        allActions.add(ACTION_STREAM_MUTE_CHANGED)
        allActions.add(ACTION_MASTER_MUTE_CHANGED)
        allActions.addAll(discoveredDiagnosticActions)
        allActions.addAll(customDiagnosticActions)
        for (act in allActions) {
            if (act.isNotBlank()) filter.addAction(act)
        }

        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                if (intent == null) return
                // Skip noisy every-minute TIME_TICK so real CAN/BT/Call/Volume events stay visible
                if (intent.action == Intent.ACTION_TIME_TICK) return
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

    @Synchronized
    private fun unregisterDiagnosticReceiver() {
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
        diagnosticHandler.removeCallbacks(diagnosticPoll)
        diagnosticHandler.post {
            registerDiagnosticReceiver()
            startVendorListeners()
            val knownActions = discoveredDiagnosticActions.size
            if (knownActions == 0) {
                VendorApkScan.packages(this).forEach { rememberDiscoveredActions(VendorApkScan.of(this, it)) }
            }
            if (discoveredDiagnosticActions.size > knownActions) registerDiagnosticReceiver()
            lastWatchedSettingsSnapshot = querySettingsMap(filteredOnly = false)
            lastAudioStateSnapshot = readAudioManagerSnapshot()
            lastGetpropSnapshot = readGetpropMap()
            diagnosticHandler.removeCallbacks(diagnosticPoll)
            diagnosticHandler.postDelayed(diagnosticPoll, DIAGNOSTIC_POLL_MS)

            val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
            val count = DIAGNOSTIC_BROADCAST_ACTIONS.size + 6 + discoveredDiagnosticActions.size + customDiagnosticActions.size
            appendDiagnosticLine(
                "[$ts] [SNIFFER] Started ($count Intent actions incl. ${discoveredDiagnosticActions.size} auto-discovered QF001 + full Settings/Audio/getprop diff)"
            )
        }
        return true
    }

    private val diagnosticPoll = object : Runnable {
        override fun run() {
            if (!diagnosticSnifferActive) return
            try {
                val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())

                // 1. Full Settings.System / Global diff
                val currentSettings = querySettingsMap(filteredOnly = false)
                val prevSettings = lastWatchedSettingsSnapshot
                for ((k, v) in currentSettings) {
                    val old = prevSettings[k]
                    if (old != v && k !in NOISY_SETTINGS) {
                        appendDiagnosticLine("[$ts] [SETTINGS_DIFF] $k: ${old ?: "<new>"} -> $v")
                    }
                }
                lastWatchedSettingsSnapshot = currentSettings

                // 2. AudioManager state diff (call/SCO/speaker/volume)
                val currentAudio = readAudioManagerSnapshot()
                if (currentAudio.isNotEmpty() && currentAudio != lastAudioStateSnapshot) {
                    appendDiagnosticLine("[$ts] [AUDIO_DIFF] $currentAudio")
                    lastAudioStateSnapshot = currentAudio
                }

                // 3. Key getprop diff (can/bt/qf/air/temp) — skip noisy foreground activity tracking props
                val currentProps = readGetpropMap()
                val prevProps = lastGetpropSnapshot
                for ((k, v) in currentProps) {
                    if (k.contains("top_pkg") || k.contains("top_class") || k.contains("top_package") || k.contains("current.activity") ||
                        k.startsWith("init.svc") || k.startsWith("debug.")) {
                        continue
                    }
                    val old = prevProps[k]
                    if (old != null && old != v) {
                        appendDiagnosticLine("[$ts] [PROP_DIFF] $k: $old -> $v")
                    }
                }
                lastGetpropSnapshot = currentProps
            } catch (_: Exception) {
                // Ignore diff poll error
            }
            if (diagnosticSnifferActive) {
                diagnosticHandler.postDelayed(this, DIAGNOSTIC_POLL_MS)
            }
        }
    }

    internal fun stopDiagnosticSniffer(): Boolean {
        val wasActive = diagnosticSnifferActive
        diagnosticSnifferActive = false
        unregisterDiagnosticReceiver()
        if (diagnosticThread.isInitialized()) diagnosticHandler.removeCallbacks(diagnosticPoll)
        if (wasActive) synchronized(this) { (vendorListeners - alwaysListening).forEach { it.stop() } }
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
            registerDiagnosticReceiver()
        }
        val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
        appendDiagnosticLine("[$ts] [SNIFFER] Added custom action: $cleaned")
        return true
    }

    internal fun clearDiagnosticLog(): Boolean {
        diagnosticLog.clear()
        vendorListeners.forEach { it.clear() }
        notifyWebDiagnosticsUpdated()
        return true
    }

    internal fun getDiagnosticsStateJson(): String {
        val eventsArr = JSONArray()
        diagnosticLog.newest(DIAGNOSTIC_LINES_ON_SCREEN).forEach { eventsArr.put(it) }
        val customArr = JSONArray()
        for (act in customDiagnosticActions) {
            customArr.put(act)
        }
        return JSONObject().apply {
            put("active", diagnosticSnifferActive)
            put(
                "watchedActionCount",
                DIAGNOSTIC_BROADCAST_ACTIONS.size + 6 + discoveredDiagnosticActions.size + customDiagnosticActions.size
            )
            put("customActions", customArr)
            put("events", eventsArr)
            put("eventCount", diagnosticLog.size)
        }.toString()
    }

    internal fun fullDiagnosticLog(): String {
        val fromServices = vendorListeners.flatMap { it.summary() }
        return hideAddresses(diagnosticLog.newest().joinToString("\n")) +
            if (fromServices.isEmpty()) "" else "\n\nDATA FROM THE RADIO'S SERVICES\n" + fromServices.joinToString("\n")
    }

    private fun vendorListener(
        service: String,
        register: String,
        remove: String,
        finished: String?,
        hideTexts: Boolean = false,
        onMessage: (String) -> Unit = {}
    ) =
        VendorListener(service, register, remove, finished, packageName, hideTexts, { diagnosticSnifferActive }, ::onCarMessage, onMessage) { text ->
            val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
            appendDiagnosticLine("[$ts] [${service.uppercase(Locale.ROOT)}] $text")
        }

    /** Stopping on another thread must not leave them running */
    @Synchronized
    private fun startVendorListeners() {
        if (diagnosticSnifferActive) start(vendorListeners)
    }

    /** Runs all the time, so that a report also has what the car said only once, at its start */
    private fun startCarDataListener() {
        diagnosticHandler.post {
            synchronized(this) { if (!isDestroyed) start(alwaysListening) }
            readHeadlights()
        }
    }

    /** The messages tell only about changes, but QF001 also keeps the present state as a property */
    private fun readHeadlights() {
        val on = readGetpropMap()["sys.qf.vehicle.headlight_state"]?.toBooleanStrictOrNull() ?: return
        if (on == headlights) return
        headlights = on
        runOnUiThread { carOverlay.headlights = on }
        dispatchToWeb("sync3-android-headlights", "null")
    }

    internal fun showCarWarning(text: String, icon: String) = runOnUiThread {
        carWarning = Pair(text, icon).takeIf { text.isNotEmpty() }
        if (carWarning == null) carOverlay.hideWarning() else showCarWarningOverApps()
    }

    private fun showCarWarningOverApps() = overOtherApps {
        carWarning?.let { (text, icon) ->
            carOverlay.showWarning(text, icon) { dispatchToWeb("sync3-android-car-warning-dismissed", "null") }
        }
    }

    private fun onCarRolling(rolling: Boolean) {
        rollingHandler.removeCallbacksAndMessages(null)
        // A rolling car keeps telling its speed, so silence means that the last message got lost
        if (rolling) rollingHandler.postDelayed({ onCarRolling(false) }, 5000L)
        if (rolling == isCarRolling) return
        isCarRolling = rolling
        dispatchToWeb("sync3-android-car-rolling", "$rolling")
    }

    /** Shows in a report what the number means, before anything relies on it */
    @SuppressLint("MissingPermission")
    private fun logSpeed(raw: Int) {
        val now = SystemClock.elapsedRealtime()
        if (speedSamples >= 120 || now - lastSpeedSampleMs < 10_000L) return
        lastSpeedSampleMs = now
        val fix = try {
            (getSystemService(Context.LOCATION_SERVICE) as LocationManager).getLastKnownLocation(LocationManager.GPS_PROVIDER)
        } catch (_: Exception) {
            null
        }
        if (fix == null || !fix.hasSpeed() || now - fix.elapsedRealtimeNanos / 1_000_000L > 2000L) return
        speedSamples++
        val ts = SimpleDateFormat("HH:mm:ss.SSS", Locale.US).format(Date())
        appendDiagnosticLine("[$ts] [SPEED] car=$raw, GPS=${"%.1f".format(Locale.US, fix.speed * 3.6f)} km/h")
    }

    private fun onCarMessage(message: ByteArray) {
        CarData.batteryVolts(message)?.let { volts ->
            if (volts != carBatteryVolts) {
                carBatteryVolts = volts
                dispatchToWeb("sync3-android-car-battery", "$volts")
            }
        }
        CarData.doors(message)?.let { doors ->
            if (doors != carDoors) {
                carDoors = doors
                dispatchToWeb("sync3-android-car-doors", "$doors")
                overOtherApps { if (it.doors) carOverlay.showDoors(doors, it) }
                runOnUiThread { doorQuiet.onDoors(doors) }
            }
        }
        CarData.rawSpeed(message)?.let { speed ->
            CarData.isRolling(speed)?.let(::onCarRolling)
            if (speed > 0) logSpeed(speed)
        }
        CarData.headlights(message)?.let { on ->
            headlights = on
            runOnUiThread { carOverlay.headlights = on }
            // Every time: the head unit also changes the brightness then
            dispatchToWeb("sync3-android-headlights", "null")
        }
        val climate = CarData.climate(message) ?: return
        if (climate == lastCarClimate) return
        val before = lastCarClimate
        lastCarClimate = climate
        latestCanbusClimateJson = JSONObject().apply {
            put("sourceAction", "mcu_service")
            put("updatedAt", System.currentTimeMillis())
            climate.driverC?.let { put("driverTempC", it) }
            climate.passengerC?.let { put("passengerTempC", it) }
            put("fanSpeed", climate.fanSpeed)
            put("ac", climate.ac)
            put("power", climate.power)
            put("dual", climate.dual)
            put("auto", climate.auto)
            put("recirculation", climate.recirculation)
            put("toWindshield", climate.toWindshield)
            put("toFace", climate.toFace)
            put("toFeet", climate.toFeet)
        }.toString()
        notifyWebClimateUpdated()
        if (before != null && CarData.isTouched(before, climate)) {
            dispatchToWeb("sync3-android-climate-touched", "null")
            overOtherApps { if (it.climate) carOverlay.showClimate(climate, it) }
        }
    }

    internal fun showsOverApps() = carPopups.overApps && Settings.canDrawOverlays(this)

    /** The launcher shows the same by itself while it is in front */
    private fun overOtherApps(show: (CarPopupSettings) -> Unit) = runOnUiThread {
        val settings = carPopups
        if (!isInFront && !isDestroyed && settings.overApps) show(settings)
    }

    private fun start(listeners: List<VendorListener>) {
        val loaders = listOf("com.qf.framework", "com.qf.bluetooth")
            .mapNotNull { getQfApkClassLoader(it) } + classLoader
        listeners.forEach { listener ->
            listener.start(getSystemBinder(listener.serviceName)) { name ->
                loaders.firstNotNullOfOrNull { loader ->
                    try {
                        loader.loadClass(name)
                    } catch (_: ClassNotFoundException) {
                        null
                    }
                }
            }
        }
    }

    /** Head units often report a density unrelated to their panel, which decides how big things look */
    @Suppress("DEPRECATION")
    private fun screenInfo(): String {
        val real = android.util.DisplayMetrics()
        windowManager.defaultDisplay.getRealMetrics(real)
        return "Screen: ${real.widthPixels}x${real.heightPixels} | dpi=${real.densityDpi} " +
            "(factory ${android.util.DisplayMetrics.DENSITY_DEVICE_STABLE}) | " +
            "panel=${real.xdpi.toInt()}x${real.ydpi.toInt()} ppi | " +
            "launcher window=${webView.width}x${webView.height} | " +
            "font size=${resources.configuration.fontScale}\nApp windows: ${AppWindow.support(this)}"
    }

    /** Answers with a `sync3-android-diag-scan` event */
    internal fun startVehicleDiagnosticsScan() {
        diagnosticHandler.post {
            val report = try {
                hideAddresses(scanVehicleDiagnosticsText())
            } catch (error: Exception) {
                ErrorLog.write("DIAGNOSTICS", "The scan failed", error)
                ""
            }
            dispatchToWeb("sync3-android-diag-scan", JSONObject.quote(report))
        }
    }

    @SuppressLint("MissingPermission")
    /** The maker of the head unit decides whether apps may change the mode of Android. */
    private fun darkModeInfo(): String {
        val mode = (getSystemService(Context.UI_MODE_SERVICE) as UiModeManager).nightMode
        val system = Resources.getSystem()
        val id = system.getIdentifier("config_lockDayNightMode", "bool", "android")
        val locked = if (id == 0) "?" else system.getBoolean(id).toString()
        return "DarkMode: $mode (1 light, 2 dark, 0 auto) | locked=$locked"
    }

    @Suppress("DEPRECATION")
    internal fun scanVehicleDiagnosticsText(): String {
        val sb = StringBuilder()
        val nowStr = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.ROOT).format(Date())
        sb.appendLine("=== SYNC3 HEAD-UNIT DIAGNOSTICS ($nowStr) ===")
        sb.appendLine("Model: ${Build.MANUFACTURER} ${Build.MODEL} | Brand: ${Build.BRAND}")
        sb.appendLine("Device: ${Build.DEVICE} | Board: ${Build.BOARD} | Hardware: ${Build.HARDWARE}")
        sb.appendLine("Display: ${Build.DISPLAY}")
        sb.appendLine("Android: ${Build.VERSION.RELEASE} (SDK ${Build.VERSION.SDK_INT})")
        sb.appendLine(screenInfo())
        sb.appendLine(darkModeInfo())
        sb.appendLine("AudioState: ${readAudioManagerSnapshot()} | autoSwitchCallToSpeaker=$autoSwitchCallToSpeaker")
        sb.appendLine()

        // 1. Deep APK Introspection of QF001 / ROCO K706 CANBUS & Bluetooth APKs
        sb.appendLine("=== APK INTROSPECTION (QF001 / CAN / BT / FRAMEWORK) ===")
        for (pkg in VendorApkScan.packages(this)) {
            val res = VendorApkScan.of(this, pkg)
            rememberDiscoveredActions(res)
            sb.appendLine("APK: ${res.packageName} (${res.sourcePath.ifBlank { "not-found" }})")
            if (res.error != null) {
                sb.appendLine("  ERR: ${res.error}")
            } else {
                if (res.aidl.isNotEmpty()) {
                    sb.appendLine("  AIDL/SVC (${res.aidl.size}): ${res.aidl.joinToString(", ")}")
                }
                if (res.actions.isNotEmpty()) {
                    sb.appendLine("  ACTIONS (${res.actions.size}): ${res.actions.joinToString(", ")}")
                }
                if (res.signals.isNotEmpty()) {
                    sb.appendLine("  KEYS/METHODS (${res.signals.size}): ${res.signals.joinToString(", ")}")
                }
            }
        }
        sb.appendLine()

        // 2. Registered System Binder Services (service list)
        sb.appendLine("=== SYSTEM BINDER SERVICES (FILTERED) ===")
        try {
            val proc = Runtime.getRuntime().exec(arrayOf("service", "list"))
            val svcRegex = Regex(
                "(qf|bt|bluetooth|can|car|vehicle|goc|mcu|audio|telecom|media|misc|radio|volume)",
                RegexOption.IGNORE_CASE
            )
            var count = 0
            BufferedReader(InputStreamReader(proc.inputStream)).use { br ->
                var line = br.readLine()
                while (line != null && count < 45) {
                    if (svcRegex.containsMatchIn(line)) {
                        sb.appendLine("  ${line.trim()}")
                        count++
                    }
                    line = br.readLine()
                }
            }
            if (count == 0) sb.appendLine("  (none matched)")
        } catch (e: Exception) {
            sb.appendLine("  service list unavailable: ${e.message}")
        }
        sb.appendLine()

        // 2b. QF001 Binder Interface Methods (bluetooth_server / btBinderPool / util_service)
        sb.appendLine("=== QF001 BINDER INTERFACE METHODS ===")
        sb.append(introspectQfBinderMethods())
        sb.appendLine()

        // 3. Bluetooth Raw State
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
                    sb.appendLine("  DEV: $name [$mac] compatConn=${isDeviceConnectedCompat(dev, adapter)}, rawIsConn=$rawIsConn, rawBatt=$rawBatt")
                }
            }
        } catch (e: Exception) {
            sb.appendLine("BT scan error: ${e.message}")
        }
        sb.appendLine()

        // 4. Matched Settings.System / Global
        sb.appendLine("=== SETTINGS (SYSTEM & GLOBAL MATCHED) ===")
        val settingsMap = querySettingsMap(filteredOnly = true)
        if (settingsMap.isEmpty()) {
            sb.appendLine("  (none matched)")
        } else {
            settingsMap.entries.take(70).forEach { (k, v) ->
                sb.appendLine("  $k = $v")
            }
        }

        return sb.toString()
    }

    /** Shares a file rather than plain text: long reports exceed what an Intent can carry. */
    internal fun shareText(name: String, text: String): Boolean {
        return try {
            val safeName = name.filter { it.isLetterOrDigit() }.ifEmpty { "report" }
            val dir = File(cacheDir, "reports").apply { mkdirs() }
            val report = File(dir, "sync3-$safeName.txt").apply { writeText(text) }
            val uri = FileProvider.getUriForFile(this, "$packageName.files", report)
            val send = Intent(Intent.ACTION_SEND)
                .setType("text/plain")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            startActivity(Intent.createChooser(send, null))
            true
        } catch (_: Exception) {
            false
        }
    }

    internal fun takeScreenshot(name: String) = runOnUiThread {
        Screenshots.take(this, name) { saved ->
            if (!::webView.isInitialized) return@take
            try {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sync3-android-screenshot', { detail: $saved }));",
                    null
                )
            } catch (_: Exception) {
                // The page is gone, the picture is not
            }
        }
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
                    activity.runOnUiThread { AppWindowActivity.close(packageName) }
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    activity.startActivity(intent)
                    // It takes the whole screen now and is not to come back in its window
                    activity.notifyWebWindowClosed(packageName)
                    true
                } else {
                    false
                }
            } catch (e: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun openInWindow(
            packageName: String,
            uri: String,
            left: Double,
            top: Double,
            right: Double,
            bottom: Double
        ): Boolean = activity.openAppInWindow(packageName, uri, left, top, right, bottom)

        @JavascriptInterface
        fun isWindowOpen(packageName: String): Boolean = AppWindowActivity.isOpen(packageName)

        @JavascriptInterface
        fun isAndroidBarOnTop(): Boolean = activity.androidBarOnTop

        @JavascriptInterface
        fun getAndroidBarHeight(): Int = activity.androidBarHeight()

        @JavascriptInterface
        fun hideOtherWindows(packageName: String) =
            activity.runOnUiThread { AppWindowActivity.hideOthers(packageName) }

        @JavascriptInterface
        fun closeWindow(packageName: String) = activity.runOnUiThread {
            AppWindowActivity.closeWindow(activity, packageName)
        }

        @JavascriptInterface
        fun quitApp(packageName: String) = activity.runOnUiThread {
            AppWindowActivity.quit(activity, packageName)
        }

        @JavascriptInterface
        fun checkUncovered() = activity.checkUncovered()

        @JavascriptInterface
        fun getWindowSupport(): String = AppWindow.support(activity)

        @JavascriptInterface
        fun openDeveloperOptions(): Boolean = activity.openDeveloperOptions()

        @JavascriptInterface
        fun speak(text: String, language: String) = activity.voiceGuide.speak(text, language)

        @JavascriptInterface
        fun stopSpeaking() = activity.voiceGuide.stop()

        @JavascriptInterface
        fun openVoiceSettings(): Boolean = activity.voiceGuide.openSettings()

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
        fun endActiveCall(): Boolean = activity.endActiveCall()

        @JavascriptInterface
        fun answerRingingCall(): Boolean = activity.answerRingingCall()

        @JavascriptInterface
        fun rejectRingingCall(): Boolean = activity.rejectRingingCall()

        @JavascriptInterface
        fun playRadio(requestJson: String) {
            activity.runOnUiThread { RadioPlaybackService.play(activity, requestJson) }
        }

        @JavascriptInterface
        fun controlRadio(action: String) {
            activity.runOnUiThread {
                when (action) {
                    "pause" -> RadioPlaybackService.pause()
                    "resume" -> RadioPlaybackService.resume()
                    "stop" -> RadioPlaybackService.stop()
                }
            }
        }

        @JavascriptInterface
        fun setRadioMuted(muted: Boolean) {
            activity.runOnUiThread { RadioPlaybackService.setMuted(muted) }
        }

        @JavascriptInterface
        fun getRadioStateJson(): String = RadioPlaybackService.lastStateJson

        @JavascriptInterface
        fun setRadioResumeEnabled(enabled: Boolean) =
            RadioPlaybackService.setResumeEnabled(activity, enabled)

        @JavascriptInterface
        fun shouldResumeRadio(): Boolean = RadioPlaybackService.shouldResume(activity)

        @JavascriptInterface
        fun openOverlayPermission(): Boolean = CallOverlay.openPermissionScreen(activity)

        @JavascriptInterface
        fun getAppIconsJson(): String = try {
            AppIcon.listJson(activity)
        } catch (e: Exception) {
            ErrorLog.write("AppIcon", "${e.javaClass.simpleName}: ${e.message}")
            "[]"
        }

        @JavascriptInterface
        fun setAppIcon(id: String) {
            try {
                AppIcon.select(activity, id)
            } catch (e: Exception) {
                ErrorLog.write("AppIcon", "${e.javaClass.simpleName}: ${e.message}")
            }
        }

        @JavascriptInterface
        fun isDefaultLauncher(): Boolean = HomeRole.isDefault(activity)

        @JavascriptInterface
        fun requestDefaultLauncher() = activity.runOnUiThread { activity.homeRole.request() }

        @JavascriptInterface
        fun getShareReceiverJson(): String = activity.shareReceiver.stateJson()

        @JavascriptInterface
        fun setShareReceiver(enabled: Boolean) =
            activity.runOnUiThread { activity.shareReceiver.setEnabled(enabled) }

        @JavascriptInterface
        fun openShareWebPage(): String = activity.shareReceiver.openWebPage()

        @JavascriptInterface
        fun setShareCode(ask: Boolean) =
            activity.runOnUiThread { activity.shareReceiver.setAskForCode(ask) }

        @JavascriptInterface
        fun allowSharePairing() = activity.runOnUiThread { activity.shareReceiver.allowPairing() }

        @JavascriptInterface
        fun answerSharePairing(accept: Boolean) =
            activity.runOnUiThread { activity.shareReceiver.answerPairing(accept) }

        @JavascriptInterface
        fun forgetSharePhones() = activity.runOnUiThread { activity.shareReceiver.forgetPhones() }

        @JavascriptInterface
        fun installUpdate(url: String) = activity.appUpdater.start(url)

        @JavascriptInterface
        fun getErrorLog(): String = ErrorLog.readTail()

        @JavascriptInterface
        fun logError(message: String) = ErrorLog.write("UI", message)

        @JavascriptInterface
        fun clearErrorLog() = ErrorLog.clear()

        @JavascriptInterface
        fun shareText(name: String, text: String): Boolean = activity.shareText(name, text)

        /** Answers with a `sync3-android-car-app-shared` event: false when it did not work */
        @JavascriptInterface
        fun shareCarApp() {
            Thread {
                val shared = CarAppExport.share(activity)
                activity.runOnUiThread {
                    try {
                        activity.webView.evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('sync3-android-car-app-shared', { detail: $shared }));",
                            null
                        )
                    } catch (_: Exception) {
                        // The page is gone
                    }
                }
            }.start()
        }

        /** Answers with a `sync3-android-screenshot` event */
        @JavascriptInterface
        fun takeScreenshot(name: String) = activity.takeScreenshot(name)

        /** Number of kept pictures, -1 when this Android cannot take them */
        @JavascriptInterface
        fun getScreenshotCount(): Int = if (Screenshots.isSupported) Screenshots.count(activity) else -1

        @JavascriptInterface
        fun shareScreenshots(): Boolean = Screenshots.share(activity)

        @JavascriptInterface
        fun clearScreenshots() = Screenshots.clear(activity)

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
                put("overlay", CallOverlay.isAllowed(activity))
            }.toString()
        }

        @JavascriptInterface
        fun isBluetoothOn(): Boolean = try {
            (activity.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter?.isEnabled == true
        } catch (_: Exception) {
            false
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
                            put("batteryIsCoarse", activity.isBatteryCoarse(addr))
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
                val playingPackage =
                    activity.getPrimaryMediaController(fromAnyApp = true)?.packageName.orEmpty()
                val controller = activity.getPrimaryMediaController()
                if (controller == null) {
                    return JSONObject().apply {
                        put("hasPermission", true)
                        put("active", false)
                        put("playingPackage", playingPackage)
                    }.toString()
                }

                val meta = controller.metadata
                val state = controller.playbackState
                val pkg = controller.packageName ?: ""
                val title = (
                    meta?.getString(MediaMetadata.METADATA_KEY_TITLE)
                        ?: meta?.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE)
                    )?.trim().orEmpty()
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
                        put("playingPackage", playingPackage)
                    }.toString()
                }

                val artBitmap = meta?.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART)
                    ?: meta?.getBitmap(MediaMetadata.METADATA_KEY_ART)
                    ?: meta?.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON)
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
                    put("playingPackage", playingPackage)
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
        fun setMediaSourcePackages(packages: String) {
            activity.mediaSourcePackages = packages.split(',').filter { it.isNotBlank() }.toSet()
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
                } else if (activity.getPrimaryMediaController(fromAnyApp = true) != null) {
                    // A media key would reach another app than the one chosen on the screen
                    false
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

        /** Dark or light for all of Android. Android 11+ and some head units refuse; false then. */
        @JavascriptInterface
        fun setAndroidDarkMode(dark: Boolean): Boolean {
            val wanted = if (dark) UiModeManager.MODE_NIGHT_YES else UiModeManager.MODE_NIGHT_NO
            return try {
                val uiMode = activity.getSystemService(Context.UI_MODE_SERVICE) as UiModeManager
                if (uiMode.nightMode != wanted) uiMode.nightMode = wanted
                uiMode.nightMode == wanted
            } catch (e: Exception) {
                ErrorLog.write("UIMODE", "Android refused the dark mode change", e)
                false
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
                put("max", activity.volumeMax)
                put("muted", muted)
            }.toString()
        }

        @JavascriptInterface
        fun setSystemVolume(level: Int) = writeVolume(level, activity.useSystemVolumeUi)

        /** For changes the driver did not ask for: no volume bar on the screen. */
        @JavascriptInterface
        fun setSystemVolumeQuietly(level: Int) = writeVolume(level, showBar = false)

        private fun writeVolume(level: Int, showBar: Boolean) {
            try {
                val audio = activity.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    ?: return
                activity.lastAppVolumeWriteMs = System.currentTimeMillis()
                val max = activity.volumeMax
                val clamped = level.coerceIn(0, max)
                if (activity.qfVolumeValue >= 0) {
                    activity.qfVolumeValue = clamped
                    activity.qfVolumeMuted = clamped == 0
                }
                val maxVol = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
                val target = Math.round(clamped.toFloat() / max * maxVol).coerceIn(0, maxVol)
                val flags = if (showBar) AudioManager.FLAG_SHOW_UI else 0
                audio.setStreamVolume(AudioManager.STREAM_MUSIC, target, flags)
                activity.syncSystemVolumeToWeb(showOverlay = false, force = true)
            } catch (e: Exception) {
                // Ignore if device restricts volume
            }
        }

        @JavascriptInterface
        fun toggleSystemMute(): Boolean {
            return try {
                activity.setMusicMuted(
                    !activity.readSystemVolumeState().second,
                    if (activity.useSystemVolumeUi) AudioManager.FLAG_SHOW_UI else 0
                )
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
                activity.lastAppVolumeWriteMs = System.currentTimeMillis()
                if (activity.qfVolumeValue >= 0) {
                    activity.qfVolumeValue = (activity.qfVolumeValue + delta).coerceIn(0, activity.volumeMax)
                    if (activity.qfVolumeValue > 0) activity.qfVolumeMuted = false
                }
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

        /** Whether the volume is also shown on top of other apps */
        @JavascriptInterface
        fun setVolumeOverApps(enabled: Boolean) {
            activity.volumeOverApps = enabled
        }

        /** The settings of Android itself or of the head unit's maker, whichever answers */
        @JavascriptInterface
        fun openAndroidSettings(): Boolean = try {
            activity.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            true
        } catch (e: Exception) {
            ErrorLog.write("SETTINGS", "Could not open the Android settings", e)
            false
        }

        /** Whether an open door pauses and mutes the music, see [DoorQuiet] */
        @JavascriptInterface
        fun setDoorQuiet(enabled: Boolean, resumesMusic: Boolean) {
            activity.doorQuiet.isEnabled = enabled
            activity.doorQuiet.resumesMusic = resumesMusic
        }

        /** Climate and open doors on top of other apps, see [CarPopupSettings] */
        @JavascriptInterface
        fun setCarPopups(json: String) {
            activity.carPopups = try {
                CarPopupSettings(JSONObject(json))
            } catch (_: org.json.JSONException) {
                return
            }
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
        fun getCarBatteryVolts(): Double = activity.carBatteryVolts

        @JavascriptInterface
        fun getCarDoors(): Int = activity.carDoors

        @JavascriptInterface
        fun isCarRolling(): Boolean = activity.isCarRolling

        /** 1 on, 0 off, -1 not known */
        @JavascriptInterface
        fun getHeadlights(): Int = when (activity.headlights) {
            true -> 1
            false -> 0
            null -> -1
        }

        /** An empty text takes it away */
        @JavascriptInterface
        fun setCarWarning(text: String, icon: String) = activity.showCarWarning(text, icon)

        /** Only where the warning itself can be seen */
        @JavascriptInterface
        fun playWarningChime() = activity.runOnUiThread {
            if (activity.isInFront || activity.showsOverApps()) activity.warningChime.play()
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
        fun getDiagnosticLog(): String = activity.fullDiagnosticLog()

        @JavascriptInterface
        fun startVehicleDiagnosticsScan() = activity.startVehicleDiagnosticsScan()

        @JavascriptInterface
        fun copyTextToClipboard(text: String): Boolean = activity.copyTextToClipboardCompat(text)

        @JavascriptInterface
        fun setBackgroundGps(enabled: Boolean) {
            activity.runOnUiThread { activity.updateBackgroundGps(enabled) }
        }

        @JavascriptInterface
        fun setAutoSwitchCallToSpeaker(enabled: Boolean) {
            activity.updateAutoSwitchCallToSpeaker(enabled)
        }

        @JavascriptInterface
        fun transferCallAudioToPhoneSpeaker(): Boolean {
            return activity.transferCallAudioToPhoneSpeaker(reason = "MANUAL_BTN", scheduleRetry = false)
        }

        @JavascriptInterface
        fun setAutoStartConfig(json: String) {
            activity.updateAutoStartConfigJson(json)
        }

        @JavascriptInterface
        fun triggerAutoStartNow(): Boolean {
            return activity.runAutoStartSequence(trigger = "MANUAL_TEST", forceManual = true)
        }

        @JavascriptInterface
        fun getNativeDspPackage(): String = activity.findNativeDspPackage()

        @JavascriptInterface
        fun openNativeDspEqualizer(): Boolean = activity.openNativeDspEqualizer()
    }
}
