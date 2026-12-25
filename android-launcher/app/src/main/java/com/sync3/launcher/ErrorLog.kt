package com.sync3.launcher

import android.app.ActivityManager
import android.app.Application
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build
import android.os.Process
import java.io.File
import java.io.PrintWriter
import java.io.StringWriter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class Sync3Application : Application() {
    override fun onCreate() {
        super.onCreate()
        ErrorLog.init(this)
    }
}

/** Crashes and serious errors kept in a file, so a problem met on the road can be examined later. */
object ErrorLog {
    private const val MAX_BYTES = 256 * 1024L
    private const val MAX_ENTRY_CHARS = 6000
    private const val PREFS = "sync3_error_log"
    private const val KEY_LAST_EXIT = "last_exit_ms"

    private var dir: File? = null

    /** Shared with other apps through the FileProvider, see res/xml/file_paths.xml */
    val file: File? get() = dir?.let { File(it, "errors.log") }
    private val olderFile: File? get() = dir?.let { File(it, "errors.old.log") }

    fun init(app: Application) {
        dir = File(app.filesDir, "logs").apply { mkdirs() }
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, error ->
            write("CRASH", "Thread ${thread.name}, ${versionOf(app)}", error)
            if (previous != null) previous.uncaughtException(thread, error)
            else Process.killProcess(Process.myPid())
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) logPreviousExits(app)
    }

    /** Freezes, native crashes and low-memory kills leave no exception; Android reports them later. */
    private fun logPreviousExits(app: Application) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        try {
            val prefs = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val lastSeen = prefs.getLong(KEY_LAST_EXIT, 0L)
            val manager = app.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
            val exits = manager.getHistoricalProcessExitReasons(app.packageName, 0, 10)
                .filter { it.timestamp > lastSeen }
                .sortedBy { it.timestamp }
            for (exit in exits) {
                val reason = when (exit.reason) {
                    ApplicationExitInfo.REASON_ANR -> "app not responding"
                    ApplicationExitInfo.REASON_CRASH_NATIVE -> "native crash"
                    ApplicationExitInfo.REASON_LOW_MEMORY -> "killed: low memory"
                    ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE -> "killed: too much CPU or memory"
                    ApplicationExitInfo.REASON_INITIALIZATION_FAILURE -> "failed to start"
                    else -> null // Normal exits, updates, and crashes already logged above
                } ?: continue
                write("EXIT", "$reason at ${stamp(exit.timestamp)} (${exit.description.orEmpty()})")
            }
            exits.lastOrNull()?.let { prefs.edit().putLong(KEY_LAST_EXIT, it.timestamp).apply() }
        } catch (_: Exception) {
            // The log is best effort
        }
    }

    @Synchronized
    fun write(tag: String, message: String, error: Throwable? = null) {
        val target = file ?: return
        try {
            val details = error?.let {
                StringWriter().also { out -> it.printStackTrace(PrintWriter(out)) }.toString()
            }
            val entry = listOfNotNull("[${stamp(System.currentTimeMillis())}] [$tag] $message", details)
                .joinToString("\n")
                .take(MAX_ENTRY_CHARS)
            if (target.length() > MAX_BYTES) {
                olderFile?.let { older ->
                    older.delete()
                    target.renameTo(older)
                }
            }
            target.appendText(entry.trimEnd() + "\n")
        } catch (_: Exception) {
            // Never let logging cause another failure
        }
    }

    /** Newest entries that fit in [maxChars]. */
    @Synchronized
    fun readTail(maxChars: Int = 40_000): String = try {
        listOfNotNull(olderFile, file)
            .filter { it.exists() }
            .joinToString("") { it.readText() }
            .takeLast(maxChars)
    } catch (_: Exception) {
        ""
    }

    @Synchronized
    fun clear() {
        file?.delete()
        olderFile?.delete()
    }

    private fun stamp(ms: Long): String =
        SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.ROOT).format(Date(ms))

    fun versionOf(context: Context): String = try {
        context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: "?"
    } catch (_: Exception) {
        "?"
    }
}
