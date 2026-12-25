package com.sync3.launcher

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageInfo
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import androidx.core.content.pm.PackageInfoCompat
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Downloads a launcher APK from this project's GitHub releases and opens the Android installer.
 * Android itself refuses an APK signed with a different key than the installed launcher.
 */
class AppUpdater(
    private val activity: Activity,
    private val onState: (state: String, percent: Int) -> Unit
) {
    private val running = AtomicBoolean(false)
    private val apk = File(File(activity.cacheDir, "updates"), "launcher.apk")

    fun start(url: String) {
        if (!url.startsWith(RELEASE_URL_PREFIX) || !url.endsWith(".apk")) {
            onState("error", 0)
            return
        }
        if (!running.compareAndSet(false, true)) return
        Thread {
            try {
                onState("downloading", 0)
                download(url)
                when {
                    !isNewerLauncher() -> {
                        apk.delete()
                        onState("not-newer", 0)
                    }
                    !mayInstall() -> {
                        onState("needs-permission", 0)
                        openInstallPermission()
                    }
                    else -> {
                        openInstaller()
                        onState("installing", 100)
                    }
                }
            } catch (e: Exception) {
                ErrorLog.write("UPDATE", "Update failed", e)
                onState("error", 0)
            } finally {
                running.set(false)
            }
        }.start()
    }

    private fun download(url: String) {
        apk.parentFile?.mkdirs()
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = 15_000
        conn.readTimeout = 20_000
        conn.setRequestProperty("User-Agent", "Sync3Launcher")
        try {
            if (conn.responseCode != 200) throw IOException("HTTP ${conn.responseCode}")
            val total = conn.contentLength.toLong()
            // Already downloaded, e.g. before the install permission was granted
            if (total > 0 && apk.length() == total && readApkInfo() != null) return
            var done = 0L
            var lastPercent = 0
            conn.inputStream.use { input ->
                apk.outputStream().use { output ->
                    val buffer = ByteArray(64 * 1024)
                    while (true) {
                        val n = input.read(buffer)
                        if (n < 0) break
                        output.write(buffer, 0, n)
                        done += n
                        val percent = if (total > 0) (done * 100 / total).toInt() else 0
                        if (percent != lastPercent) {
                            lastPercent = percent
                            onState("downloading", percent)
                        }
                    }
                }
            }
            if (total > 0 && done != total) throw IOException("Incomplete download: $done of $total")
        } finally {
            conn.disconnect()
        }
    }

    private fun readApkInfo(): PackageInfo? = activity.packageManager.getPackageArchiveInfo(apk.path, 0)

    private fun isNewerLauncher(): Boolean {
        val info = readApkInfo() ?: throw IOException("Not a valid APK")
        if (info.packageName != activity.packageName) throw IOException("Unexpected package ${info.packageName}")
        val installed = activity.packageManager.getPackageInfo(activity.packageName, 0)
        return PackageInfoCompat.getLongVersionCode(info) > PackageInfoCompat.getLongVersionCode(installed)
    }

    private fun mayInstall(): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.O || activity.packageManager.canRequestPackageInstalls()

    private fun openInstallPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        try {
            activity.startActivity(
                Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:${activity.packageName}")
                )
            )
        } catch (_: Exception) {
            // Some head units lack this screen; the installer then shows its own prompt
            openInstaller()
        }
    }

    private fun openInstaller() {
        val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.files", apk)
        activity.startActivity(
            Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        )
    }

    private companion object {
        const val RELEASE_URL_PREFIX = "https://github.com/nikarmo/Sync-Launcher/releases/download/"
    }
}
