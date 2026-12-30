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
import androidx.core.graphics.PathParser

/** Small volume bar shown on top of Waze and other apps when the knob is turned. Main thread only. */
class VolumeOverlay(private val context: Context) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val handler = Handler(Looper.getMainLooper())
    private val hideLater = Runnable { hide() }
    private var bar: VolumeBarView? = null

    fun show(level: Int, max: Int, muted: Boolean) {
        if (!CallOverlay.isAllowed(context)) return hide()
        val view = bar ?: addBar() ?: return
        view.set(level, max, muted)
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
    private var max = 1
    private var muted = false

    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2.1f
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    private val number = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        textSize = 28f
        textAlign = Paint.Align.RIGHT
        typeface = Typeface.DEFAULT_BOLD
    }
    /** The same drawing as SpeakerIcon in the launcher, in 32 x 32 */
    private val speaker = path(
        "M6.2 12.2h3a2 2 0 0 0 1.25-.44l4.1-3.3A1.5 1.5 0 0 1 17 9.63v12.74a1.5 1.5 0 0 1-2.45 1.17l-4.1-3.3" +
            "a2 2 0 0 0-1.25-.44h-3A2.2 2.2 0 0 1 4 17.6v-3.2a2.2 2.2 0 0 1 2.2-2.2Z"
    )
    private val waves = listOf(path("M22.4 12.4a5.2 5.2 0 0 1 0 7.2"), path("M26.2 9a10 10 0 0 1 0 14"))
    private val cross = path("M22.7 13.4l5.2 5.2m0-5.2-5.2 5.2")

    fun set(level: Int, max: Int, muted: Boolean) {
        this.max = max
        this.level = if (muted) 0 else level.coerceIn(0, max)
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

        canvas.save()
        canvas.translate(12f, 12f)
        canvas.scale(1.25f, 1.25f)
        line.color = if (muted) color else Color.WHITE
        canvas.drawPath(speaker, line)
        if (muted) {
            canvas.drawPath(cross, line)
        } else {
            waves.forEachIndexed { i, wave ->
                line.alpha = if (level * 3 > max * (i + 1)) 255 else 64
                canvas.drawPath(wave, line)
            }
        }
        canvas.restore()

        val barLeft = 62f
        val barRight = right - 60f
        fill.color = Color.rgb(51, 65, 85)
        canvas.drawRoundRect(RectF(barLeft, 28f, barRight, 36f), 4f, 4f, fill)
        if (level > 0) {
            fill.color = color
            val end = barLeft + (barRight - barLeft) * level / max
            canvas.drawRoundRect(RectF(barLeft, 28f, maxOf(end, barLeft + 8f), 36f), 4f, 4f, fill)
        }
        canvas.drawText(level.toString(), right - 16f, 42f, number)
    }

    private fun path(data: String): Path = PathParser.createPathFromPathData(data)
}
