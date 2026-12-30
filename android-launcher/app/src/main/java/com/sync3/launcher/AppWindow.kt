package com.sync3.launcher

import android.app.ActivityOptions
import android.content.Context
import android.content.Intent
import android.graphics.Rect
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.window.SplashScreen

/**
 * Opens other apps in a floating window above the launcher.
 *
 * Android has no public API for this. The window mode is passed as an extra launch option, and
 * systems without free-form windows ignore it and open the app full screen.
 */
internal object AppWindow {
    // Hidden constants of ActivityOptions / WindowConfiguration
    private const val KEY_WINDOWING_MODE = "android.activity.windowingMode" // Android 9+
    private const val WINDOWING_MODE_FULLSCREEN = 1
    private const val WINDOWING_MODE_FREEFORM = 5
    private const val KEY_STACK_ID = "android.activity.launchStackId" // Android 7-8.1
    private const val FULLSCREEN_STACK_ID = 1
    private const val FREEFORM_STACK_ID = 2

    fun intentFor(context: Context, packageName: String, uri: String): Intent? {
        val pm = context.packageManager
        val withUri = uri.takeIf { it.isNotBlank() }
            ?.let { Intent(Intent.ACTION_VIEW, Uri.parse(it)).setPackage(packageName) }
            ?.takeIf { it.resolveActivity(pm) != null }
        return (withUri ?: pm.getLaunchIntentForPackage(packageName))
            ?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    fun options(bounds: Rect): Bundle =
        ActivityOptions.makeBasic().setLaunchBounds(bounds).apply {
            // A plain start screen: the system one flashes a large icon in the small window
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                setSplashScreenStyle(SplashScreen.SPLASH_SCREEN_STYLE_SOLID_COLOR)
            }
        }.toBundle().apply {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                putInt(KEY_WINDOWING_MODE, WINDOWING_MODE_FREEFORM)
            } else {
                putInt(KEY_STACK_ID, FREEFORM_STACK_ID)
            }
        }

    /** Turns a window back into a full-screen app. Android moves it only when a place is given too. */
    fun fullScreenOptions(): Bundle =
        ActivityOptions.makeBasic().setLaunchBounds(Rect()).toBundle().apply {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                putInt(KEY_WINDOWING_MODE, WINDOWING_MODE_FULLSCREEN)
            } else {
                putInt(KEY_STACK_ID, FULLSCREEN_STACK_ID)
            }
        }

    /** Short technical summary the driver can pass on when windows do not work. */
    fun support(context: Context): String {
        val feature = context.packageManager
            .hasSystemFeature("android.software.freeform_window_management")
        return "Android ${Build.VERSION.RELEASE}, ${Build.MODEL}, " +
            "freeform=${if (feature) 1 else 0}/${globalFlag(context, "enable_freeform_support")}, " +
            "resizable=${globalFlag(context, "force_resizable_activities")}"
    }

    private fun globalFlag(context: Context, key: String): String = try {
        Settings.Global.getInt(context.contentResolver, key, 0).toString()
    } catch (e: SecurityException) {
        "?"
    }
}
