package com.sync3.launcher

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.Typeface
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager

/** Small volume bar shown on top of Waze and other apps when the knob is turned. Main thread only. */
class VolumeOverlay(private val context: Context) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val handler = Handler(Looper.getMainLooper())
    private val hideLater = Runnable { hide() }
    private var bar: VolumeBarView? = null

    fun show(level: Int, muted: Boolean) {
        if (!CallOverlay.isAllowed(context)) return hide()
        val view = bar ?: addBar() ?: return
        view.set(level, muted)
        handler.removeCallbacks(hideLater)
        handler.postDelayed(hideLater, VISIBLE_MS)
    }

    fun hide() {
        handler.removeCallbacks(hideLater)
        val view = bar ?: return
        bar = null
        try {
            windowManager.removeViewImmediate(view)
        } catch (_: Exception) {
            // Already gone
        }
    }

    private fun addBar(): VolumeBarView? {
        val density = context.resources.displayMetrics.density
        val params = WindowManager.LayoutParams(
            (WIDTH_DP * density).toInt(),
            (HEIGHT_DP * density).toInt(),
            CallOverlay.WINDOW_TYPE,
            // Touches go through to the app below
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            // Turn directions are on the left in most navigation apps
            gravity = Gravity.TOP or Gravity.END
            x = (12 * density).toInt()
            y = (12 * density).toInt()
        }
        return try {
            VolumeBarView(context).also {
                windowManager.addView(it, params)
                bar = it
            }
        } catch (e: Exception) {
            ErrorLog.write("VOLUME", "Could not show the volume over another app", e)
            null
        }
    }

    private companion object {
        const val VISIBLE_MS = 2200L
        const val WIDTH_DP = 264
        const val HEIGHT_DP = 64
    }
}

/** Sized in dp, not sp: a larger system font must not push the number out of the bar. */
internal class VolumeBarView(context: Context) : View(context) {
    private var level = 0
    private var muted = false

    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2.5f
        strokeCap = Paint.Cap.ROUND
    }
    private val number = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        textSize = 28f
        textAlign = Paint.Align.RIGHT
        typeface = Typeface.DEFAULT_BOLD
    }
    private val speaker = Path().apply {
        moveTo(18f, 27f)
        lineTo(24f, 27f)
        lineTo(32f, 20f)
        lineTo(32f, 44f)
        lineTo(24f, 37f)
        lineTo(18f, 37f)
        close()
    }

    fun set(level: Int, muted: Boolean) {
        this.level = if (muted) 0 else level.coerceIn(0, MAX_LEVEL)
        this.muted = muted
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        val density = resources.displayMetrics.density
        canvas.scale(density, density)
        val right = width / density
        val color = if (muted) Color.rgb(239, 68, 68) else Color.rgb(56, 152, 255)

        fill.color = Color.argb(240, 15, 23, 36)
        canvas.drawRoundRect(RectF(0f, 0f, right, height / density), 16f, 16f, fill)

        fill.color = if (muted) color else Color.WHITE
        canvas.drawPath(speaker, fill)
        line.color = fill.color
        if (muted) {
            canvas.drawLine(38f, 27f, 48f, 37f, line)
            canvas.drawLine(48f, 27f, 38f, 37f, line)
        } else {
            canvas.drawArc(RectF(31f, 25f, 41f, 39f), -55f, 110f, false, line)
            if (level > MAX_LEVEL / 2) canvas.drawArc(RectF(31f, 19f, 48f, 45f), -55f, 110f, false, line)
        }

        val barLeft = 62f
        val barRight = right - 60f
        fill.color = Color.rgb(51, 65, 85)
        canvas.drawRoundRect(RectF(barLeft, 28f, barRight, 36f), 4f, 4f, fill)
        if (level > 0) {
            fill.color = color
            val end = barLeft + (barRight - barLeft) * level / MAX_LEVEL
            canvas.drawRoundRect(RectF(barLeft, 28f, maxOf(end, barLeft + 8f), 36f), 4f, 4f, fill)
        }
        canvas.drawText(level.toString(), right - 16f, 42f, number)
    }

    private companion object {
        const val MAX_LEVEL = 30
    }
}
