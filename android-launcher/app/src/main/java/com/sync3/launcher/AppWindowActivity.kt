package com.sync3.launcher

import android.app.Activity
import android.app.ActivityManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Rect
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import java.util.concurrent.CopyOnWriteArrayList

/**
 * The launcher's own floating window, in which another app runs.
 *
 * Android opens an app that already runs where it was the last time, also full screen, and lets
 * only the owner of a window move it. An app started for a result runs in the window of whoever
 * started it, so this empty activity lies under the app and keeps the window ours.
 */
class AppWindowActivity : Activity() {
    private var appPackage = ""
    private var bounds = Rect()
    private var openedAt = 0L
    private var replaced = false
    private val handler = Handler(Looper.getMainLooper())

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        appPackage = intent.data?.schemeSpecificPart.orEmpty()
        bounds = Rect.unflattenFromString(intent.getStringExtra(EXTRA_BOUNDS)) ?: Rect()
        openedAt = SystemClock.elapsedRealtime()
        if (intent.getBooleanExtra(EXTRA_FETCH, false)) {
            fetchEscaped()
            return
        }
        open += this
        if (savedInstanceState != null) return
        // Android may move a new window aside when another one already starts in the same corner
        moveTo(bounds)
        val app = AppWindow.intentFor(this, appPackage, intent.getStringExtra(EXTRA_URI).orEmpty())
        try {
            // Without "new task": the app has to stay in this window
            startActivityForResult(app!!.setFlags(0), REQUEST_APP)
            // Without floating windows everything is full screen anyway
            if (isInMultiWindowMode) handler.postDelayed({ checkLeft() }, CHECK_MS)
        } catch (e: Exception) {
            ErrorLog.write("AppWindow", "${e.javaClass.simpleName}: ${e.message}")
            openOutside(this, appPackage, "", bounds)
            closeQuietly()
        }
    }

    /** The driver left the app with the back button, or it ended by itself. */
    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        val wasWindow = isInMultiWindowMode
        finishAndRemoveTask()
        if (!wasWindow) return
        // Going on to a full-screen window of its own looks the same as ending
        val (app, name, place) = Triple(applicationContext, appPackage, bounds)
        whenLauncherIsCovered(RESULT_CHECKS_MS) { fetch(app, name, place) }
    }

    /** Some apps go on from their start screen to a window of their own, usually full screen. */
    private fun checkLeft(seenEmpty: Boolean = false) {
        if (isFinishing || isDestroyed) return
        @Suppress("DEPRECATION")
        val windows = ownTasks(this).associate { (_, info) -> info.persistentId to info.numActivities }
        val isEmpty = windows[taskId] == 1
        if (SystemClock.elapsedRealtime() - openedAt >= WATCH_MS) {
            // Start screens may take long, or wait for a login. The back button empties the window
            // as well, but then it closes at once.
            if (isEmpty && seenEmpty) {
                fetch(applicationContext, appPackage, bounds)
                closeQuietly()
            } else {
                handler.postDelayed({ checkLeft(isEmpty) }, LATE_CHECK_MS)
            }
        } else if (isEmpty) {
            leaving(this).edit().putBoolean(appPackage, true).apply()
            // Windows are numbered one after another, so the app's own one comes right after ours.
            // Android 10 moves it here, also out of the full screen, and remembers the place.
            moveTask(generateSequence(taskId + 1) { it + 1 }.first { it !in windows }, bounds)
            keepInWindow(this, appPackage, "", bounds)
            closeQuietly()
        } else {
            handler.postDelayed({ checkLeft() }, CHECK_MS)
        }
    }

    /** Moves the app's own window here: the newest one, so its number comes right before ours. */
    private fun fetchEscaped() {
        @Suppress("DEPRECATION")
        val windows = ownTasks(this).map { (_, info) -> info.persistentId }
        moveTask(generateSequence(taskId - 1) { it - 1 }.first { it !in windows }, bounds)
        closeQuietly()
    }

    private fun moveTo(place: Rect) {
        bounds = place
        moveTask(taskId, place)
    }

    /** For five seconds after the home button Android 11 and older ignore requests to show a window. */
    private fun moveAfterHomeButton() {
        if (Build.VERSION.SDK_INT > Build.VERSION_CODES.R) return
        val wait = launcherShownAt + HOME_BUTTON_MS - SystemClock.elapsedRealtime()
        val place = bounds
        if (wait > 0) handler.postDelayed({ if (bounds == place && !isFinishing) moveTo(place) }, wait)
    }

    private fun moveTask(id: Int, place: Rect) {
        try {
            getSystemService(ActivityManager::class.java)
                .moveTaskToFront(id, 0, AppWindow.options(place))
        } catch (e: Exception) {
            ErrorLog.write("AppWindow", "${e.javaClass.simpleName}: ${e.message}")
        }
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        open -= this
        if (isFinishing && appPackage.isNotEmpty() && !replaced) onClosed?.invoke(appPackage)
        super.onDestroy()
    }

    private fun closeQuietly() {
        replaced = true
        open -= this
        finishAndRemoveTask()
    }

    private fun isUnder(place: Rect): Boolean {
        val common = Rect()
        return common.setIntersect(bounds, place) && common.width() * 2 > minOf(bounds.width(), place.width())
    }

    companion object {
        private const val EXTRA_URI = "uri"
        private const val EXTRA_BOUNDS = "bounds"
        private const val EXTRA_FETCH = "fetch"
        private const val REQUEST_APP = 1

        /** Slow head units need a while to get past an app's start screen */
        private const val WATCH_MS = 12_000L
        private const val CHECK_MS = 700L
        private const val LATE_CHECK_MS = 1500L
        private const val HOME_BUTTON_MS = 5200L

        /** Slow head units need a while to bring an app up */
        private val OPENING_CHECKS_MS = longArrayOf(1500, 3000, 5000, 8000)
        private val RESULT_CHECKS_MS = longArrayOf(1500, 3000)

        private val mainHandler = Handler(Looper.getMainLooper())
        @Volatile private var expectedVisible = 0

        /** Also asked from the web page's thread */
        private val open = CopyOnWriteArrayList<AppWindowActivity>()

        /** Called with the package of an app whose window the driver closed */
        var onClosed: ((String) -> Unit)? = null
        var launcherShownAt = 0L
        var isLauncherVisible: () -> Boolean = { true }

        /** Shows the app at [bounds]; one that is open already only moves there. */
        fun show(context: Context, packageName: String, uri: String, bounds: Rect) {
            val shown = open.lastOrNull { it.appPackage == packageName }
            if (shown != null && uri.isBlank()) {
                shown.moveTo(bounds)
                shown.moveAfterHomeButton()
                return
            }
            open.filter { it.appPackage == packageName || it.isUnder(bounds) }
                .forEach { it.closeQuietly() }
            closeForgotten(context, packageName)
            if (leaves(context, packageName)) {
                openOutside(context, packageName, uri, bounds)
                return
            }
            startWindow(context, packageName, bounds) { putExtra(EXTRA_URI, uri) }
        }

        private fun startWindow(context: Context, packageName: String, bounds: Rect, extras: Intent.() -> Unit) =
            context.startActivity(
                Intent(context, AppWindowActivity::class.java)
                    .addFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK or
                            Intent.FLAG_ACTIVITY_NEW_DOCUMENT or
                            Intent.FLAG_ACTIVITY_MULTIPLE_TASK
                    )
                    .setData(Uri.fromParts("package", packageName, null))
                    .putExtra(EXTRA_BOUNDS, bounds.flattenToString())
                    .apply(extras),
                AppWindow.options(bounds)
            )

        @Suppress("DEPRECATION")
        private fun ownTasks(context: Context) =
            context.getSystemService(ActivityManager::class.java).appTasks
                .mapNotNull { task -> runCatching { task to task.taskInfo }.getOrNull() }

        /** Android may have restarted the launcher while its window stayed open. */
        private fun closeForgotten(context: Context, packageName: String) {
            val window = ComponentName(context, AppWindowActivity::class.java)
            ownTasks(context)
                .filter { (_, info) ->
                    info.baseIntent.component == window &&
                        info.baseIntent.data?.schemeSpecificPart == packageName
                }
                .forEach { (task, _) -> task.finishAndRemoveTask() }
        }

        /** Apps that do not stay in the launcher's window */
        private fun leaving(context: Context) =
            context.getSharedPreferences("apps_leaving_window", Context.MODE_PRIVATE)

        private fun leaves(context: Context, packageName: String): Boolean =
            leaving(context).getBoolean(packageName, false)

        /** Opens the app in a window of its own. Android decides where, if the app runs already. */
        private fun openOutside(context: Context, packageName: String, uri: String, bounds: Rect) {
            start(context, packageName, uri, bounds, 0)
            keepInWindow(context, packageName, uri, bounds)
        }

        /** An app that covers the whole launcher after all is started anew. */
        private fun keepInWindow(context: Context, packageName: String, uri: String, bounds: Rect) {
            val app = context.applicationContext
            whenLauncherIsCovered(OPENING_CHECKS_MS) {
                ErrorLog.write("AppWindow", "$packageName opened full screen, starting it anew")
                start(app, packageName, uri, bounds, Intent.FLAG_ACTIVITY_CLEAR_TASK)
            }
        }

        private fun whenLauncherIsCovered(checksMs: LongArray, action: () -> Unit) {
            val expected = ++expectedVisible
            for (delay in checksMs) mainHandler.postDelayed({
                if (expected == expectedVisible && !isLauncherVisible()) {
                    expectedVisible++
                    action()
                }
            }, delay)
        }

        /** The driver opens something else, which may well cover the launcher. */
        fun allowCovering() {
            expectedVisible++
        }

        private fun fetch(context: Context, packageName: String, bounds: Rect) {
            ErrorLog.write("AppWindow", "$packageName left its window, fetching it")
            leaving(context).edit().putBoolean(packageName, true).apply()
            startWindow(context, packageName, bounds) { putExtra(EXTRA_FETCH, true) }
        }

        private fun start(context: Context, packageName: String, uri: String, bounds: Rect, flags: Int) {
            val app = AppWindow.intentFor(context, packageName, uri) ?: return
            try {
                context.startActivity(app.addFlags(flags), AppWindow.options(bounds))
            } catch (e: Exception) {
                ErrorLog.write("AppWindow", "${e.javaClass.simpleName}: ${e.message}")
            }
        }

        fun isOpen(packageName: String): Boolean =
            open.any { it.appPackage == packageName && it.isInMultiWindowMode }

        /** Puts the other windows behind the launcher, where they stay open. */
        fun hideOthers(packageName: String) {
            open.filter { it.appPackage != packageName }.forEach { it.moveTaskToBack(true) }
        }

        /** The same app is about to open full screen. */
        fun close(packageName: String) {
            open.filter { it.appPackage == packageName }.forEach { it.closeQuietly() }
        }
    }
}
