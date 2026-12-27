package com.sync3.launcher

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/** Answer / reject card shown on top of Waze and other apps while the phone rings. */
class CallOverlay(
    private val context: Context,
    private val onAnswer: () -> Unit,
    private val onReject: () -> Unit
) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var card: View? = null

    fun show(name: String, number: String) {
        hide()
        if (!isAllowed(context)) return
        val params = WindowManager.LayoutParams(
            minOf(dp(560), context.resources.displayMetrics.widthPixels - dp(24)),
            WindowManager.LayoutParams.WRAP_CONTENT,
            WINDOW_TYPE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            // The top belongs to turn directions and to Android's own call notification
            gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
            y = dp(12)
        }
        try {
            val view = buildCard(name, number)
            windowManager.addView(view, params)
            card = view
        } catch (e: Exception) {
            ErrorLog.write("CALL", "Could not show the call over another app", e)
        }
    }

    fun hide() {
        val view = card ?: return
        card = null
        try {
            windowManager.removeViewImmediate(view)
        } catch (_: Exception) {
            // Already gone
        }
    }

    private fun buildCard(name: String, number: String): View {
        val title = name.ifEmpty { number }.ifEmpty { context.getString(R.string.call_unknown) }
        val subtitle = context.getString(R.string.call_incoming) +
            if (name.isNotEmpty() && number.isNotEmpty()) " · $number" else ""
        return LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(14), dp(16), dp(16))
            background = rounded(Color.rgb(15, 23, 36), 18)
            addView(text(subtitle, 15f, Color.rgb(160, 176, 196)))
            addView(text(title, 26f, Color.WHITE).apply { typeface = Typeface.DEFAULT_BOLD })
            addView(
                LinearLayout(context).apply {
                    addView(button(R.string.call_answer, Color.rgb(22, 128, 60), onAnswer), buttonParams(0))
                    addView(button(R.string.call_reject, Color.rgb(200, 30, 30), onReject), buttonParams(dp(12)))
                },
                LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(68)).apply {
                    topMargin = dp(12)
                }
            )
        }
    }

    private fun buttonParams(startMargin: Int) =
        LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f).apply {
            marginStart = startMargin
        }

    private fun text(value: String, size: Float, textColor: Int) = TextView(context).apply {
        text = value
        textSize = size
        setTextColor(textColor)
        maxLines = 1
        ellipsize = TextUtils.TruncateAt.END
    }

    private fun button(label: Int, color: Int, action: () -> Unit) = Button(context).apply {
        setText(label)
        isAllCaps = false
        textSize = 20f
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(Color.WHITE)
        background = rounded(color, 12)
        setOnClickListener {
            hide()
            action()
        }
    }

    private fun rounded(color: Int, radiusDp: Int) = GradientDrawable().apply {
        setColor(color)
        cornerRadius = dp(radiusDp).toFloat()
    }

    private fun dp(value: Int) = (value * context.resources.displayMetrics.density).toInt()

    companion object {
        @Suppress("DEPRECATION")
        internal val WINDOW_TYPE = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            WindowManager.LayoutParams.TYPE_PHONE
        }

        fun isAllowed(context: Context): Boolean = Settings.canDrawOverlays(context)

        fun openPermissionScreen(context: Context): Boolean {
            val app = Uri.parse("package:${context.packageName}")
            return listOf(
                Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, app),
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app)
            ).any { intent ->
                try {
                    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                    true
                } catch (_: Exception) {
                    false
                }
            }
        }
    }
}
