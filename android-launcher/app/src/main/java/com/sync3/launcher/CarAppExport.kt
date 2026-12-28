package com.sync3.launcher

import android.app.Activity
import android.content.Intent
import androidx.core.content.FileProvider
import java.io.File
import java.util.zip.Deflater
import java.util.zip.ZipEntry
import java.util.zip.ZipFile
import java.util.zip.ZipOutputStream

/**
 * Shares the code of the head unit's own car app, for finding out how it talks to the car.
 * Pictures and native libraries stay out: they are of no use and make the file too big to send.
 */
object CarAppExport {
    private const val CAR_APP = "com.qf.vehicle"

    /** Takes seconds on a head unit, so not for the main thread */
    fun share(activity: Activity): Boolean = try {
        val source = File(activity.packageManager.getApplicationInfo(CAR_APP, 0).sourceDir)
        val target = File(File(activity.cacheDir, "reports").apply { mkdirs() }, "sync3-carapp.zip")
        if (copyCode(source, target) == 0) {
            target.delete()
            throw IllegalStateException("no code in the app")
        }
        val send = Intent(Intent.ACTION_SEND)
            .setType("application/zip")
            .putExtra(
                Intent.EXTRA_STREAM,
                FileProvider.getUriForFile(activity, "${activity.packageName}.files", target)
            )
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        activity.runOnUiThread { activity.startActivity(Intent.createChooser(send, null)) }
        true
    } catch (e: Exception) {
        ErrorLog.write("CAR APP", "Could not share the code of $CAR_APP", e)
        false
    }

    /** Returns the number of copied files */
    internal fun copyCode(apk: File, target: File): Int {
        var copied = 0
        ZipFile(apk).use { zip ->
            ZipOutputStream(target.outputStream().buffered()).use { out ->
                out.setLevel(Deflater.BEST_COMPRESSION)
                zip.entries().asSequence().filter { isCode(it.name) }.forEach { entry ->
                    out.putNextEntry(ZipEntry(entry.name))
                    zip.getInputStream(entry).use { it.copyTo(out) }
                    out.closeEntry()
                    copied++
                }
            }
        }
        return copied
    }

    private fun isCode(name: String) =
        !name.contains('/') && name.startsWith("classes") && name.endsWith(".dex")
}
