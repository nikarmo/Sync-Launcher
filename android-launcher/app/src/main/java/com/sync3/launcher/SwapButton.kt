package com.sync3.launcher

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.os.Build
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import androidx.core.graphics.PathParser
import kotlin.math.abs

/**
 * Round button by the line between the two halves of the screen, on top of the app windows, which
 * swaps the sides. It can be dragged up and down, out of the way of an app's own buttons. Main thread only.
 */
internal class SwapButton(private val context: Context, private val onTap: () -> Unit) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val prefs = context.getSharedPreferences("swap_button", Context.MODE_PRIVATE)
    private val size = (SIZE_DP * context.resources.displayMetrics.density).toInt()
    private var button: View? = null
    private var shownAt: Triple<Int, Int, Int>? = null

    /**
     * [windows] tells which halves have an app window: left, right or both. The rest is in pixels of
     * the screen: the line between the halves, and how far the button may go.
     *
     * Android 10 takes a touch just outside a window, even one on this button, as the start of
     * resizing it, and the next touch then moves the window. So the button lies within the only
     * window, and with two of them also out of the grip of the other one.
     */
    fun show(windows: String, middle: Int, top: Int, bottom: Int) {
        val density = context.resources.displayMetrics.density
        val left = when (windows) {
            "left" -> middle - size - (GAP_DP * density).toInt()
            "right" -> middle + (GAP_DP * density).toInt()
            else -> middle + ((GRIP_DP + GAP_DP) * density).toInt()
        }
        val place = Triple(left, top, bottom)
        // Another screen of the launcher asks again, and the button would blink
        if (button != null && shownAt == place) return
        hide()
        val room = bottom - top - size
        if (room <= 0 || !CallOverlay.isAllowed(context)) return
        val params = WindowManager.LayoutParams(
            size,
            size,
            CallOverlay.WINDOW_TYPE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply {
            @SuppressLint("RtlHardcoded")
            gravity = Gravity.TOP or Gravity.LEFT
            x = left
            y = top + (room * prefs.getFloat(KEY_PLACE, MIDDLE)).toInt()
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        val view = SwapButtonView(context)
        view.contentDescription = context.getString(R.string.swap_sides)
        view.setOnClickListener { onTap() }
        letDrag(view, params, top, room)
        // Some systems count from below their own bar or from beside the camera
        val wantedX = params.x
        val wantedY = params.y
        view.addOnLayoutChangeListener(object : View.OnLayoutChangeListener {
            override fun onLayoutChange(v: View, l: Int, t: Int, r: Int, b: Int, ol: Int, ot: Int, or: Int, ob: Int) {
                v.removeOnLayoutChangeListener(this)
                v.post {
                    if (button !== v) return@post
                    val place = IntArray(2).also(v::getLocationOnScreen)
                    if (place[0] == wantedX && place[1] == wantedY) return@post
                    params.x += wantedX - place[0]
                    params.y += wantedY - place[1]
                    windowManager.updateViewLayout(v, params)
                }
            }
        })
        try {
            windowManager.addView(view, params)
            button = view
            shownAt = place
        } catch (e: Exception) {
            ErrorLog.write("AppWindow", "Could not show the swap button", e)
        }
    }

    fun hide() {
        val view = button ?: return
        button = null
        try {
            windowManager.removeViewImmediate(view)
        } catch (_: Exception) {
            // Already gone
        }
    }

    @SuppressLint("ClickableViewAccessibility") // A tap still goes through performClick
    private fun letDrag(view: View, params: WindowManager.LayoutParams, top: Int, room: Int) {
        val slop = ViewConfiguration.get(context).scaledTouchSlop
        var fingerY = 0f
        var startY = 0
        var startPlace = 0
        var place = 0
        var dragged = false
        view.setOnTouchListener { v, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    fingerY = event.rawY
                    startY = params.y
                    startPlace = IntArray(2).also(v::getLocationOnScreen)[1] - top
                    dragged = false
                }
                MotionEvent.ACTION_MOVE -> {
                    val moved = (event.rawY - fingerY).toInt()
                    if (abs(moved) > slop) dragged = true
                    if (dragged && button === v) {
                        place = (startPlace + moved).coerceIn(0, room)
                        params.y = startY + place - startPlace
                        windowManager.updateViewLayout(v, params)
                    }
                }
                MotionEvent.ACTION_UP ->
                    if (dragged) {
                        prefs.edit().putFloat(KEY_PLACE, place.toFloat() / room).apply()
                    } else {
                        v.performClick()
                    }
            }
            true
        }
    }

    private companion object {
        const val SIZE_DP = 52
        const val GAP_DP = 2
        const val GRIP_DP = 30
        const val KEY_PLACE = "place"
        const val MIDDLE = 0.5f
    }
}

private class SwapButtonView(context: Context) : View(context) {
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(235, 15, 23, 36) }
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 1.5f
        color = Color.argb(150, 255, 255, 255)
    }
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2.2f
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
        color = Color.WHITE
    }
    /** Drawn on a square of 24 */
    private val arrows = PathParser.createPathFromPathData("M8 3L4 7l4 4M4 7h16M16 21l4-4l-4-4M20 17H4")

    override fun onDraw(canvas: Canvas) {
        val density = resources.displayMetrics.density
        canvas.scale(density, density)
        val middle = width / density / 2
        canvas.drawCircle(middle, middle, middle - 1f, fill)
        canvas.drawCircle(middle, middle, middle - 1f, edge)
        canvas.translate(middle - 12f, middle - 12f)
        canvas.drawPath(arrows, line)
    }
}
