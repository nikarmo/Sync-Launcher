package com.sync3.launcher

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.media.AudioManager
import android.net.Uri
import android.os.Bundle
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

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    companion object {
        private const val LAUNCHER_HOST = "appassets.androidplatform.net"
        private const val LAUNCHER_URL = "https://$LAUNCHER_HOST/index.html"
        private const val LOCATION_PERMISSION_CODE = 1001
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        enableFullscreenImmersiveMode()
        requestLocationPermissionIfNeeded()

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
                        openDialIntent(uri.toString())
                        return true
                    }
                    if (
                        scheme == "waze" ||
                        scheme == "geo" ||
                        host.contains("waze.com") ||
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

        // Prevent the Back key from exiting the Home Launcher
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // Intentionally keep driver on the Sync 3 Home Launcher
            }
        })
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            enableFullscreenImmersiveMode()
        }
    }

    private fun enableFullscreenImmersiveMode() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    private fun requestLocationPermissionIfNeeded() {
        val granted = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        if (!granted) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ),
                LOCATION_PERMISSION_CODE
            )
        }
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
            return activity.openDialIntent("tel:$sanitized")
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
        fun setScreenBrightness(percent: Int) {
            val clamped = percent.coerceIn(10, 100) / 100f
            activity.runOnUiThread {
                val params = activity.window.attributes
                params.screenBrightness = clamped
                activity.window.attributes = params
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
                audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, direction, 0)
            } catch (e: Exception) {
                // Ignore if device restricts stream volume adjustment
            }
        }
    }
}
