package com.sync3.launcher

import android.app.ActivityManager
import android.app.ActivityOptions
import android.app.Notification
import android.app.PendingIntent
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper

/**
 * Ends an app after its window was closed, as far as Android allows it. No app may stop another one,
 * but navigations offer a button for it in their notification, and Android 13 and older end an app
 * in the background on request, unless it is guiding.
 */
internal object AppQuitter {
    /** Some show the notification only after a while in the background */
    private val CHECKS_MS = longArrayOf(800, 2500, 5000, 9000)
    private const val RUNNING = Notification.FLAG_ONGOING_EVENT or Notification.FLAG_FOREGROUND_SERVICE
    private val QUIT = Regex(
        "(wyłącz|zamknij|zakończ|wyjdź|exit|quit|close|turn off|switch off|shut down)" +
            "( (z )?(aplikacj[ęi]|nawigacj[ęi]|app|navigation|waze|yanosika?))?",
        RegexOption.IGNORE_CASE
    )

    private val handler = Handler(Looper.getMainLooper())

    /** The last closing of each app; opening it again calls it off */
    private val closings = HashMap<String, Any>()

    /** Stops trying as soon as something else covers the launcher: it may be this very app. */
    fun quit(context: Context, packageName: String, isLauncherVisible: () -> Boolean, onPressed: () -> Unit) {
        val app = context.applicationContext
        val closing = Any()
        closings[packageName] = closing
        var pressed = false
        for (delay in CHECKS_MS) handler.postDelayed({
            if (closings[packageName] !== closing) return@postDelayed
            if (!pressed) {
                if (!isLauncherVisible()) {
                    closings -= packageName
                    return@postDelayed
                }
                pressed = pressQuit(app, packageName, onPressed)
            }
            if (delay != CHECKS_MS.last()) return@postDelayed
            closings -= packageName
            if (!pressed) {
                ErrorLog.write("AppQuitter", "$packageName has no button to quit, only ${buttons(packageName).map { it.first }}")
            }
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                app.getSystemService(ActivityManager::class.java).killBackgroundProcesses(packageName)
            }
        }, delay)
    }

    fun callOff(packageName: String) {
        closings -= packageName
    }

    private fun pressQuit(context: Context, packageName: String, onPressed: () -> Unit): Boolean {
        val button = buttons(packageName).firstOrNull { (title, _) -> QUIT.matches(title) } ?: return false
        return try {
            // Newer versions let a button open a screen of its app only with a consent
            val consent = if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) null else
                ActivityOptions.makeBasic().setPendingIntentBackgroundActivityStartMode(
                    ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED
                ).toBundle()
            button.second.send(context, 0, null, null, null, null, consent)
            onPressed()
            true
        } catch (e: PendingIntent.CanceledException) {
            false
        }
    }

    private fun buttons(packageName: String): List<Pair<String, PendingIntent>> = try {
        Sync3MediaListenerService.connected?.activeNotifications.orEmpty()
            .filter { it.packageName == packageName && it.notification.flags and RUNNING != 0 }
            .flatMap { it.notification.actions.orEmpty().toList() }
            .mapNotNull { action -> action.actionIntent?.let { action.title?.toString().orEmpty().trim() to it } }
    } catch (e: RuntimeException) {
        // Android may have just taken the access to notifications away
        emptyList()
    }
}
