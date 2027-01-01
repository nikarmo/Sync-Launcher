package com.sync3.launcher

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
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
import org.json.JSONObject
import java.io.IOException
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.roundToInt

/** What the launcher's settings say about the windows with data from the car. */
internal class CarPopupSettings(json: JSONObject) {
    val climate = json.optBoolean("climate")
    val doors = json.optBoolean("doors")
    val overApps = json.optBoolean("overApps")
    private val metric = json.optBoolean("metric", true)
    private val texts = json.optJSONObject("texts") ?: JSONObject()
    private val numbers = NumberFormat.getInstance(Locale.forLanguageTag(json.optString("lang", "pl")))
        .apply {
            // As in cabinTempText of the launcher: 22,0 is as wide as 22,5
            minimumFractionDigits = 1
            maximumFractionDigits = 1
        }

    /** In the launcher's language, which can differ from Android's */
    fun text(key: String): String = texts.optString(key)

    fun temperature(celsius: Double?): String = when {
        celsius == null -> "—"
        celsius <= 15.5 -> "LO"
        celsius >= 28.5 -> "HI"
        metric -> "${numbers.format(celsius)}°"
        else -> "${(celsius * 9 / 5 + 32).roundToInt()}°"
    }
}

/** Climate, open doors and warnings on top of Waze and other apps. Main thread only. */
internal class CarOverlay(private val context: Context) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val handler = Handler(Looper.getMainLooper())
    private val hideClimateLater = Runnable { climateView = remove(climateView) }
    private var climateView: CarClimateBar? = null
    private var doorsView: CarDoorsCard? = null
    private var warningView: CarWarningCard? = null
    /** The car in the window with the doors glows while its lights are on */
    var headlights = false
        set(on) {
            field = on
            doorsView?.headlights = on
        }

    fun showClimate(climate: CarData.Climate, settings: CarPopupSettings) {
        if (!CallOverlay.isAllowed(context)) return hide()
        val view = climateView ?: add(
            CarClimateBar(context),
            CarClimateBar.WIDTH_DP,
            CarClimateBar.HEIGHT_DP,
            Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL,
            // Touches go through to the app below
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        ).also { climateView = it } ?: return
        view.set(climate, settings)
        handler.removeCallbacks(hideClimateLater)
        handler.postDelayed(hideClimateLater, CLIMATE_VISIBLE_MS)
    }

    /** Stays until the doors are closed or the window is touched */
    fun showDoors(doors: Int, settings: CarPopupSettings) {
        if (doors == 0 || !CallOverlay.isAllowed(context)) {
            doorsView = remove(doorsView)
            return
        }
        val view = doorsView ?: add(
            CarDoorsCard(context),
            CarDoorsCard.WIDTH_DP,
            CarDoorsCard.HEIGHT_DP,
            Gravity.CENTER,
            0
        ).also { doorsView = it } ?: return
        view.setOnClickListener { doorsView = remove(doorsView) }
        view.headlights = headlights
        view.set(doors, settings)
    }

    /** Stays until [hideWarning] or a touch. [icon] is a path in 24 x 24. */
    fun showWarning(text: String, icon: String, onDismiss: () -> Unit) {
        hideWarning()
        if (!CallOverlay.isAllowed(context)) return
        warningView = add(
            CarWarningCard(context, text, icon),
            CarWarningCard.WIDTH_DP,
            CarWarningCard.HEIGHT_DP,
            Gravity.TOP or Gravity.CENTER_HORIZONTAL,
            0
        )?.apply {
            setOnClickListener {
                hideWarning()
                onDismiss()
            }
        }
    }

    fun hideWarning() {
        warningView = remove(warningView)
    }

    fun hide() {
        handler.removeCallbacks(hideClimateLater)
        climateView = remove(climateView)
        doorsView = remove(doorsView)
        hideWarning()
    }

    private fun <T : View> add(view: T, widthDp: Int, heightDp: Int, place: Int, flags: Int): T? {
        val metrics = context.resources.displayMetrics
        val params = WindowManager.LayoutParams(
            minOf((widthDp * metrics.density).toInt(), metrics.widthPixels),
            (heightDp * metrics.density).toInt(),
            CallOverlay.WINDOW_TYPE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or flags,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = place
            if (place != Gravity.CENTER) y = (12 * metrics.density).toInt()
        }
        return try {
            windowManager.addView(view, params)
            view
        } catch (e: Exception) {
            ErrorLog.write("CAR", "Could not show the car's data over another app", e)
            null
        }
    }

    private fun <T : View> remove(view: T?): T? {
        try {
            view?.let { windowManager.removeViewImmediate(it) }
        } catch (_: Exception) {
            // Already gone
        }
        return null
    }

    private companion object {
        const val CLIMATE_VISIBLE_MS = 3000L
    }
}

private val WINDOW_COLOR = Color.argb(240, 15, 23, 36)
/** Pure white glares at night */
internal val TEXT_COLOR = Color.rgb(196, 202, 211)
private val MUTED_COLOR = Color.rgb(160, 176, 196)
private val OFF_COLOR = Color.rgb(100, 116, 139)
private val ACCENT_COLOR = Color.rgb(56, 152, 255)
private val WARNING_COLOR = Color.rgb(245, 158, 11)

/** Draws in dp, not sp, so that a larger system font does not push anything out. */
internal abstract class CarPopupView(context: Context) : View(context) {
    protected val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    protected val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    private val letters = Paint(Paint.ANTI_ALIAS_FLAG)

    /** Shrinks the text when it is wider than there is room for */
    protected fun Canvas.text(
        text: String, x: Float, y: Float, size: Float, color: Int,
        bold: Boolean = false, align: Paint.Align = Paint.Align.LEFT, room: Float = Float.MAX_VALUE
    ) {
        letters.textSize = size
        letters.color = color
        letters.textAlign = align
        letters.typeface = if (bold) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
        val width = letters.measureText(text)
        if (width > room) letters.textSize = size * room / width
        drawText(text, x, y, letters)
    }

    protected fun textWidth(text: String, size: Float, bold: Boolean): Float {
        letters.textSize = size
        letters.typeface = if (bold) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
        return letters.measureText(text)
    }

    override fun onDraw(canvas: Canvas) {
        val density = resources.displayMetrics.density
        canvas.scale(density, density)
        val right = width / density
        val bottom = height / density
        fill.color = WINDOW_COLOR
        canvas.drawRoundRect(0f, 0f, right, bottom, 16f, 16f, fill)
        drawContent(canvas, right)
    }

    protected abstract fun drawContent(canvas: Canvas, right: Float)

    protected fun path(data: String): Path = PathParser.createPathFromPathData(data)
}

internal class CarClimateBar(context: Context) : CarPopupView(context) {
    private var climate: CarData.Climate? = null
    private var settings: CarPopupSettings? = null
    private val fan = path(
        "M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412" +
            "a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z"
    )

    fun set(climate: CarData.Climate, settings: CarPopupSettings) {
        this.climate = climate
        this.settings = settings
        invalidate()
    }

    override fun drawContent(canvas: Canvas, right: Float) {
        val now = climate ?: return
        val settings = settings ?: return
        val middle = right / 2
        if (!now.power) {
            canvas.text(
                "${settings.text("climate")} · ${settings.text("off")}",
                middle, 56f, 24f, TEXT_COLOR, bold = true, align = Paint.Align.CENTER, room = right - 32f
            )
            return
        }
        canvas.text(settings.temperature(now.driverC), 20f, 61f, 40f, TEXT_COLOR, room = 100f)
        canvas.text(
            settings.temperature(now.passengerC), right - 20f, 61f, 40f, TEXT_COLOR,
            align = Paint.Align.RIGHT, room = 100f
        )

        canvas.save()
        canvas.translate(middle - 112f, 14f)
        canvas.scale(1.25f, 1.25f)
        line.strokeWidth = 1.7f
        line.color = ACCENT_COLOR
        canvas.drawPath(fan, line)
        canvas.restore()
        canvas.text(now.fanSpeed.toString(), middle - 70f, 37f, 24f, TEXT_COLOR, bold = true)
        for (step in 0 until FAN_STEPS) {
            fill.color = if (step < now.fanSpeed) ACCENT_COLOR else Color.rgb(51, 65, 85)
            val left = middle - 42f + step * 22f
            canvas.drawRoundRect(left, 25f, left + 18f, 32f, 2f, 2f, fill)
        }

        val state = listOfNotNull(
            "AUTO".takeIf { now.auto },
            "A/C".takeIf { now.ac },
            "DUAL".takeIf { now.dual },
            settings.text("recirculate").takeIf { now.recirculation }
        ).joinToString(" · ")
        val room = right - 260f
        canvas.text(state, middle, 58f, 15f, TEXT_COLOR, bold = true, align = Paint.Align.CENTER, room = room)

        val vents = listOf(
            settings.text("windshield") to now.toWindshield,
            settings.text("face") to now.toFace,
            settings.text("feet") to now.toFeet
        )
        val widths = vents.map { (name) -> textWidth(name, 14f, bold = true) }
        var x = middle - (widths.sum() + VENT_GAP * (vents.size - 1)) / 2
        vents.forEachIndexed { i, (name, isOpen) ->
            canvas.text(name, x, 80f, 14f, if (isOpen) ACCENT_COLOR else OFF_COLOR, bold = true)
            x += widths[i] + VENT_GAP
        }
    }

    companion object {
        const val WIDTH_DP = 540
        const val HEIGHT_DP = 92
        private const val FAN_STEPS = 7
        private const val VENT_GAP = 16f
    }
}

/** The same drawing as OpenDoorsNotice in the launcher. */
internal class CarDoorsCard(context: Context) : CarPopupView(context) {
    private var doors = 0
    private var settings: CarPopupSettings? = null
    private val pictures = HashMap<String, Bitmap?>()
    private val smooth = Paint(Paint.FILTER_BITMAP_FLAG)
    private val place = RectF(CAR_LEFT, CAR_TOP, CAR_LEFT + CAR_WIDTH, CAR_TOP + CAR_HEIGHT)
    var headlights = false
        set(on) {
            field = on
            invalidate()
        }

    fun set(doors: Int, settings: CarPopupSettings) {
        this.doors = doors
        this.settings = settings
        invalidate()
    }

    override fun drawContent(canvas: Canvas, right: Float) {
        val settings = settings ?: return
        val open = DOORS.filter { doors and it.bit != 0 }
        if (headlights) canvas.picture("lights")
        canvas.picture("body")
        if (headlights) canvas.picture("lamps")
        canvas.picture(if (doors and 0x40 != 0) "front-door" else "mirror")
        canvas.picture(if (doors and 0x80 != 0) "front-door" else "mirror", mirrored = true)
        if (doors and 0x10 != 0) canvas.picture("rear-door")
        if (doors and 0x20 != 0) canvas.picture("rear-door", mirrored = true)
        if (doors and 0x08 != 0) canvas.picture("trunk")
        if (doors and 0x04 != 0) canvas.picture("hood-open")

        val room = right - LEFT - 16f
        var y = 96f - open.size * 12f
        canvas.text(settings.text("doorsOpen"), LEFT, y, 20f, TEXT_COLOR, bold = true, room = room)
        open.forEach {
            y += 24f
            canvas.text(settings.text(it.name), LEFT, y, 17f, MUTED_COLOR, room = room)
        }
    }

    /** The launcher's own pictures, see CarFromAbove there */
    private fun Canvas.picture(name: String, mirrored: Boolean = false) {
        val picture = pictures.getOrPut(name) {
            try {
                context.assets.open("assets/car/$name.webp").use(BitmapFactory::decodeStream)
            } catch (e: IOException) {
                ErrorLog.write("CAR", "No picture of the car: $name", e)
                null
            }
        } ?: return
        save()
        if (mirrored) scale(-1f, 1f, place.centerX(), 0f)
        drawBitmap(picture, null, place, smooth)
        restore()
    }

    private class Door(val bit: Int, val name: String)

    companion object {
        const val WIDTH_DP = 330
        const val HEIGHT_DP = 180
        private const val LEFT = 146f
        private const val CAR_LEFT = 20f
        private const val CAR_TOP = 7f
        private const val CAR_HEIGHT = 166f
        private const val CAR_WIDTH = CAR_HEIGHT * 176 / 272
        private val DOORS = listOf(
            Door(0x40, "frontLeft"),
            Door(0x80, "frontRight"),
            Door(0x10, "rearLeft"),
            Door(0x20, "rearRight"),
            Door(0x08, "trunk"),
            Door(0x04, "hood")
        )
    }
}

/** The same as CarWarnings in the launcher. */
internal class CarWarningCard(context: Context, private val text: String, icon: String) : CarPopupView(context) {
    private val icon = path(icon)

    override fun drawContent(canvas: Canvas, right: Float) {
        canvas.save()
        canvas.translate(18f, 14f)
        canvas.scale(1.5f, 1.5f)
        line.strokeWidth = 2f
        line.color = WARNING_COLOR
        canvas.drawPath(icon, line)
        canvas.restore()
        canvas.text(text, 68f, 39f, 21f, TEXT_COLOR, bold = true, room = right - 84f)
    }

    companion object {
        const val WIDTH_DP = 330
        const val HEIGHT_DP = 64
    }
}
