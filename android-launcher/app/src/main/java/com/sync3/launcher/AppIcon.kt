package com.sync3.launcher

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.util.Base64
import androidx.core.content.ContextCompat
import java.io.ByteArrayOutputStream
import org.json.JSONArray
import org.json.JSONObject

/** The icon of the launcher in the list of apps. Each one is an activity-alias in the manifest. */
internal enum class AppIcon(val id: String, private val alias: String, private val drawable: Int) {
    SYNC("sync", "IconSync", R.drawable.ic_launcher),
    FORD("ford", "IconFord", R.drawable.ic_ford);

    private fun component(context: Context) =
        ComponentName(context.packageName, "com.sync3.launcher.$alias")

    private fun isEnabled(context: Context): Boolean =
        when (context.packageManager.getComponentEnabledSetting(component(context))) {
            PackageManager.COMPONENT_ENABLED_STATE_ENABLED -> true
            PackageManager.COMPONENT_ENABLED_STATE_DEFAULT -> this == SYNC
            else -> false
        }

    private fun setEnabled(context: Context, enabled: Boolean) =
        context.packageManager.setComponentEnabledSetting(
            component(context),
            if (enabled) {
                PackageManager.COMPONENT_ENABLED_STATE_ENABLED
            } else {
                PackageManager.COMPONENT_ENABLED_STATE_DISABLED
            },
            PackageManager.DONT_KILL_APP
        )

    private fun preview(context: Context): String {
        val bitmap = Bitmap.createBitmap(PREVIEW_PX, PREVIEW_PX, Bitmap.Config.ARGB_8888)
        ContextCompat.getDrawable(context, drawable)?.run {
            setBounds(0, 0, PREVIEW_PX, PREVIEW_PX)
            draw(Canvas(bitmap))
        }
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
        return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }

    companion object {
        private const val PREVIEW_PX = 144

        fun listJson(context: Context): String = JSONArray().apply {
            entries.forEach {
                put(
                    JSONObject()
                        .put("id", it.id)
                        .put("selected", it.isEnabled(context))
                        .put("image", it.preview(context))
                )
            }
        }.toString()

        fun select(context: Context, id: String) {
            val chosen = entries.firstOrNull { it.id == id } ?: return
            // First the new one: without any icon the launcher could not be opened
            chosen.setEnabled(context, true)
            entries.filter { it != chosen }.forEach { it.setEnabled(context, false) }
        }
    }
}
