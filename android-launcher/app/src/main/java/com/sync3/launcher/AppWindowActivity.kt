package com.sync3.launcher

import android.app.Activity
import android.app.ActivityManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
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
    private var order = 0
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
        val escaped = if (wasWindow && !isWatchOver() && canAskNumbers) newWindowSince(this, taskId) else null
        if (escaped != null) {
            follow(escaped)
            return
        }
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
        if (isWatchOver()) {
            // Start screens may take long, or wait for a login. The back button empties the window
            // as well, but then it closes at once.
            if (isEmpty && seenEmpty) {
                fetch(applicationContext, appPackage, bounds)
                closeQuietly()
            } else {
                handler.postDelayed({ checkLeft(isEmpty) }, LATE_CHECK_MS)
            }
        } else if (isEmpty) {
            follow(newWindowSince(this, taskId))
        } else {
            handler.postDelayed({ checkLeft() }, CHECK_MS)
        }
    }

    private fun isWatchOver() = SystemClock.elapsedRealtime() - openedAt >= WATCH_MS

    /**
     * The app went on to a window of its own: full screen, or wherever Android likes. It can be
     * moved here all the same, and Android remembers the place.
     */
    private fun follow(window: Int?) {
        leaving(this).edit().putBoolean(appPackage, true).apply()
        place(this, appPackage, window, bounds)
        keepInWindow(this, appPackage, "", bounds)
        closeQuietly()
    }

    /** Moves the app's own window here: the newest one, so its number comes right before ours. */
    private fun fetchEscaped() {
        @Suppress("DEPRECATION")
        val windows = ownTasks(this).map { (_, info) -> info.persistentId }
        place(this, appPackage, generateSequence(taskId - 1) { it - 1 }.first { it !in windows }, bounds)
        closeQuietly()
    }

    private fun moveTo(place: Rect) {
        bounds = place
        order = ++placed
        moveTask(this, taskId, AppWindow.options(place))
    }

    /** For five seconds after the home button Android 11 and older ignore requests to show a window. */
    private fun moveAfterHomeButton() {
        if (Build.VERSION.SDK_INT > Build.VERSION_CODES.R) return
        val wait = launcherShownAt + HOME_BUTTON_MS - SystemClock.elapsedRealtime()
        val place = bounds
        if (wait > 0) handler.postDelayed({ if (bounds == place && !isFinishing) moveTo(place) }, wait)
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
        private val QUIT_CHECKS_MS = longArrayOf(1000, 2500)

        private val canAskNumbers = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
        private const val MAX_NUMBERS = 20
        private val PLACE_AGAIN_MS = longArrayOf(1000, 2500, 5000)

        private val mainHandler = Handler(Looper.getMainLooper())
        @Volatile private var expectedVisible = 0

        /** Also asked from the web page's thread */
        private val open = CopyOnWriteArrayList<AppWindowActivity>()

        /** Called with the package of an app whose window the driver closed */
        var onClosed: ((String) -> Unit)? = null
        var launcherShownAt = 0L
        var isLauncherVisible: () -> Boolean = { true }

        private fun overlap(one: Rect, other: Rect): Boolean {
            val common = Rect()
            return common.setIntersect(one, other) && common.width() * 2 > minOf(one.width(), other.width())
        }

        /**
         * An app in a window of its own, with the last place given to it. Android sometimes uses up
         * a number without a new window, so all of them are kept; it ignores those without one.
         */
        private class OwnWindow(val ids: List<Int>, val bounds: Rect) {
            /** A window placed later lies above those placed before it */
            val order = ++placed
            /** The driver has gone on to something else */
            var left = false
            var isShown = false
            var isClosed = false
            /** Full screen behind the launcher */
            var isHidden = false
        }
        private var placed = 0
        private val ownWindows = HashMap<String, OwnWindow>()

        private fun moveTask(context: Context, id: Int, options: Bundle?) {
            try {
                context.getSystemService(ActivityManager::class.java)
                    .moveTaskToFront(id, 0, options)
            } catch (e: Exception) {
                ErrorLog.write("AppWindow", "${e.javaClass.simpleName}: ${e.message}")
            }
        }

        /** Android does not tell when an app's own window closes, only that nothing covers the launcher. */
        fun onLauncherCovered(covered: Boolean) = ownWindows.values.forEach {
            if (covered) {
                it.isShown = true
            } else if (it.isShown) {
                it.isClosed = true
            }
        }

        /** Moves an app's own window: the one with this number, or the one it had before. */
        private fun place(context: Context, packageName: String, window: Int?, bounds: Rect, isStarting: Boolean = true) {
            val before = ownWindows[packageName]
            before?.left = true
            val ids = (before?.ids.orEmpty() + listOfNotNull(window)).takeLast(MAX_NUMBERS)
            val own = OwnWindow(ids, bounds)
            ownWindows[packageName] = own
            ids.forEach { moveTask(context, it, AppWindow.options(bounds)) }
            // Newer versions put the window back in the middle when the app goes on from its start screen,
            // older ones give an app that was full screen the size of its last window
            if (!isStarting || !canAskNumbers && before?.isHidden != true) return
            val app = context.applicationContext
            for (delay in PLACE_AGAIN_MS) mainHandler.postDelayed({
                if (!own.left && !own.isClosed && isLauncherVisible()) ids.forEach { moveTask(app, it, AppWindow.options(bounds)) }
            }, delay)
        }

        /**
         * The number Android gives to the next window, told by one added to the recent apps and
         * removed at once. Nothing shows on the screen; Android 10 would leave an empty window there.
         * It must not be this activity: Android refuses that as long as a window of ours is open.
         */
        private fun nextWindowNumber(activity: Activity): Int? = if (!canAskNumbers) null else try {
            val manager = activity.getSystemService(ActivityManager::class.java)
            val size = manager.appTaskThumbnailSize
            val number = manager.addAppTask(
                activity,
                Intent(activity, ShareActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_DOCUMENT or Intent.FLAG_ACTIVITY_MULTIPLE_TASK),
                null,
                Bitmap.createBitmap(size.width, size.height, Bitmap.Config.ARGB_8888)
            )
            @Suppress("DEPRECATION")
            ownTasks(activity).firstOrNull { (_, info) -> info.persistentId == number }
                ?.first?.finishAndRemoveTask()
            number.takeIf { it > 0 }
        } catch (e: Exception) {
            ErrorLog.write("AppWindow", "${e.javaClass.simpleName}: ${e.message}")
            null
        }

        /** Windows are numbered one after another: the first after [number] that is not the launcher's. */
        private fun newWindowSince(activity: Activity, number: Int): Int? {
            val next = nextWindowNumber(activity) ?: if (canAskNumbers) return null else Int.MAX_VALUE
            @Suppress("DEPRECATION")
            val own = ownTasks(activity).map { (_, info) -> info.persistentId }
            return (number + 1 until next).firstOrNull { it !in own }
        }

        /** Shows the app at [bounds]; one that is open already only moves there. */
        fun show(context: Activity, packageName: String, uri: String, bounds: Rect) {
            AppQuitter.callOff(packageName)
            val shown = open.lastOrNull { it.appPackage == packageName }
            // A window it has replaced cannot be closed from here, so it stays hidden under this one
            val from = shown?.bounds ?: ownWindows[packageName]?.bounds
            val order = shown?.order ?: ownWindows[packageName]?.order ?: 0
            if (from != null && from != bounds) {
                ownWindows.filterValues { !it.isClosed && it.order < order && overlap(it.bounds, from) }
                    .keys.forEach { place(context, it, null, bounds, isStarting = false) }
            }
            ownWindows.values.filter { overlap(it.bounds, bounds) }.forEach { it.left = true }
            if (shown != null && uri.isBlank()) {
                shown.moveTo(bounds)
                shown.moveAfterHomeButton()
                return
            }
            open.filter { it.appPackage == packageName || overlap(it.bounds, bounds) }
                .forEach { it.closeQuietly() }
            closeForgotten(context, packageName)
            if (leaves(context, packageName) && canFollowOutside(packageName)) {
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

        /**
         * Without the number of the app's window it could not be moved later. Android 11 and older
         * tell it only when the app leaves a window of ours.
         */
        private fun canFollowOutside(packageName: String): Boolean =
            canAskNumbers || ownWindows[packageName]?.let { it.ids.isNotEmpty() && !it.isClosed } == true

        /** Opens the app in a window of its own. An app that runs already comes back where it was. */
        private fun openOutside(context: Activity, packageName: String, uri: String, bounds: Rect) {
            val last = nextWindowNumber(context)
            start(context, packageName, uri, bounds, 0)
            place(context, packageName, last?.let { newWindowSince(context, it) }, bounds)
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
            windowOpenedAt = null
        }

        /** Also written from the web page's thread */
        @Volatile private var windowOpenedAt: Long? = null

        fun onWindowOpened() {
            windowOpenedAt = SystemClock.elapsedRealtime()
        }

        /** An app just opened in a window covers the launcher by itself, not the driver's choice */
        fun isCoveredByWindow(): Boolean =
            windowOpenedAt?.let { SystemClock.elapsedRealtime() - it < OPENING_CHECKS_MS.last() + 1000 } == true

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
            ownWindows.filter { (name, _) -> name != packageName }.values.forEach { it.left = true }
        }

        /**
         * An app in a window of its own cannot be closed from here, so it goes behind the launcher.
         * Samsung keeps every window on top, but not an app that has become full screen.
         */
        fun closeWindow(launcher: Activity, packageName: String) {
            val own = ownWindows[packageName]
            val isOurs = open.any { it.appPackage == packageName }
            close(packageName)
            if (isOurs && own == null) return
            allowCovering()
            own?.isHidden = true
            own?.ids?.forEach { moveTask(launcher, it, AppWindow.fullScreenOptions()) }
            moveTask(launcher, launcher.taskId, null)
            // Android 10 goes on running and drawing the app behind the launcher until something makes
            // it look again at what is covered. This does, and changes nothing else.
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) launcher.setShowWhenLocked(false)
        }

        /** Closes the window and tries to end the app as well. */
        fun quit(launcher: Activity, packageName: String) {
            closeWindow(launcher, packageName)
            val app = launcher.applicationContext
            val launcherTask = launcher.taskId
            val expected = expectedVisible
            AppQuitter.quit(app, packageName, { isLauncherVisible() }) {
                // It will come back in a new window, with another number
                ownWindows[packageName]?.isClosed = true
                // Some apps show up once more to end
                if (expected == expectedVisible) {
                    whenLauncherIsCovered(QUIT_CHECKS_MS) { moveTask(app, launcherTask, null) }
                }
            }
        }

        /** The same app is about to open full screen. */
        fun close(packageName: String) {
            AppQuitter.callOff(packageName)
            ownWindows[packageName]?.left = true
            open.filter { it.appPackage == packageName }.forEach { it.closeQuietly() }
        }
    }
}
