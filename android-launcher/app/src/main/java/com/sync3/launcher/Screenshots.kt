package com.sync3.launcher

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.PixelCopy
import androidx.core.content.FileProvider
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.concurrent.thread

/** Pictures of the launcher's own window, to show how the screens look on a real head unit. */
object Screenshots {
    private const val MAX_KEPT = 40

    val isSupported: Boolean get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O

    private fun dir(context: Context) = File(context.cacheDir, "screenshots")

    private fun files(context: Context): List<File> =
        dir(context).listFiles { file -> file.extension == "png" }?.sortedBy { it.lastModified() }.orEmpty()

    fun count(context: Context): Int = files(context).size

    /** Unlike drawing the views, copying the window's pixels also catches the map. */
    fun take(activity: Activity, name: String, onDone: (saved: Boolean) -> Unit) {
        val main = Handler(Looper.getMainLooper())
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return onDone(false)
        try {
            val view = activity.window.decorView
            val bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
            PixelCopy.request(activity.window, bitmap, { result ->
                if (result != PixelCopy.SUCCESS) {
                    onDone(false)
                } else {
                    thread {
                        val saved = save(activity.applicationContext, name, bitmap)
                        main.post { onDone(saved) }
                    }
                }
            }, main)
        } catch (error: Exception) {
            ErrorLog.write("SCREENSHOT", "Could not copy the window", error)
            onDone(false)
        }
    }

    private fun save(context: Context, name: String, bitmap: Bitmap): Boolean = try {
        val folder = dir(context).apply { mkdirs() }
        val time = SimpleDateFormat("MMdd-HHmmss-SSS", Locale.ROOT).format(Date())
        val screen = name.filter { it.isLetterOrDigit() }.ifEmpty { "screen" }
        File(folder, "sync-$time-$screen.png").outputStream().use {
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)
        }
        files(context).dropLast(MAX_KEPT).forEach { it.delete() }
        true
    } catch (error: Exception) {
        ErrorLog.write("SCREENSHOT", "Could not save the picture", error)
        false
    }

    fun share(activity: Activity): Boolean = try {
        val uris = ArrayList<Uri>(
            files(activity).map { FileProvider.getUriForFile(activity, "${activity.packageName}.files", it) }
        )
        if (uris.isEmpty()) {
            false
        } else {
            val send = Intent(Intent.ACTION_SEND_MULTIPLE)
                .setType("image/png")
                .putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            activity.startActivity(Intent.createChooser(send, null))
            true
        }
    } catch (_: Exception) {
        false
    }

    fun clear(context: Context) = files(context).forEach { it.delete() }
}
