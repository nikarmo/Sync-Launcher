package com.sync3.launcher

/**
 * Reads messages of the `mcu_service` on QF001 head units, as seen in reports from a Focus with
 * the FORD-RZ CAN box. The outside temperature has not been seen in any of them yet.
 */
internal object CarData {
    private const val LO = 0x1F
    private const val HI = 0x39
    private const val ROLLING_FROM = 100

    data class Climate(
        val driverC: Double?,
        val passengerC: Double?,
        val fanSpeed: Int,
        val ac: Boolean,
        val power: Boolean,
        val dual: Boolean,
        val auto: Boolean,
        val recirculation: Boolean,
        val toWindshield: Boolean,
        val toFace: Boolean,
        val toFeet: Boolean
    )

    /**
     * Whether somebody changed the climate on the panel. In AUTO the car itself keeps changing the
     * fan and the airflow, and touching those ends AUTO.
     */
    fun isTouched(before: Climate, now: Climate): Boolean {
        if (!before.auto || !now.auto) return before != now
        return before != now.copy(
            fanSpeed = before.fanSpeed,
            toWindshield = before.toWindshield,
            toFace = before.toFace,
            toFeet = before.toFeet
        )
    }

    /** `22 00` when the headlights go on and `22 01` when they go off; null for other messages */
    fun headlights(message: ByteArray): Boolean? = when {
        message.size != 2 || message.at(0) != 0x22 -> null
        message.at(1) == 0 -> true
        message.at(1) == 1 -> false
        else -> null
    }

    /** `29 8F` is 14.3 V */
    fun batteryVolts(message: ByteArray): Double? {
        if (message.size != 2 || message.at(0) != 0x29) return null
        return (message.at(1) / 10.0).takeIf { it in 6.0..17.0 }
    }

    /**
     * Bits of the open doors, null when the message says nothing about them. Seen: 40 and 80, each
     * for a second or two and then 00. That 40 is the front left door, and the meaning of the bits
     * of the rear doors and the trunk, still need checking in the car.
     */
    fun doors(message: ByteArray): Int? = data(message, 0x24)?.let { it.at(0) and 0xF8 }

    /**
     * The speed, it seems, null when the message does not tell. Seen in `7D`: 03 and then a number
     * that rose from 7F to F9 and fell to 0 within three seconds, with the engine still running. That
     * fits hundredths of km/h, but was not compared with another speed yet.
     */
    fun rawSpeed(message: ByteArray): Int? {
        val data = data(message, 0x7D)?.takeIf { it.size >= 3 && it.at(0) == 0x03 } ?: return null
        return data.at(1) + (data.at(2) shl 8)
    }

    /** Null in between, where a car that stops would flicker */
    fun isRolling(rawSpeed: Int): Boolean? = if (rawSpeed > ROLLING_FROM) true else if (rawSpeed == 0) false else null

    fun climate(message: ByteArray): Climate? {
        val data = data(message, 0x21)?.takeIf { it.size >= 4 } ?: return null
        val state = data.at(0)
        // Off by its button is 40 with 31.5 degrees. Turning the key gives C2 with 28.5 for a moment
        val isOff = state and 0x80 == 0 || (state and 0x02 != 0 && data.at(2) == HI && data.at(3) == HI)
        val air = data.at(1)
        return Climate(
            driverC = if (isOff) null else celsius(data.at(2)),
            passengerC = if (isOff) null else celsius(data.at(3)),
            fanSpeed = (air and 0x0F).coerceAtMost(7),
            ac = !isOff && state and 0x40 != 0,
            power = !isOff,
            // Its button lights the lamp before the temperatures differ
            dual = !isOff && (state and 0x04 != 0 || data.at(2) != data.at(3)),
            auto = !isOff && state and 0x08 != 0,
            recirculation = !isOff && state and 0x20 != 0,
            toWindshield = !isOff && air and 0x80 != 0,
            toFace = !isOff && air and 0x40 != 0,
            toFeet = !isOff && air and 0x20 != 0
        )
    }

    /** `41`, then one or more frames of the CAN box: `2E`, type, length, data, checksum */
    private fun data(message: ByteArray, type: Int): ByteArray? {
        if (message.isEmpty() || message.at(0) != 0x41) return null
        var start = 1
        while (start + 3 < message.size) {
            val end = start + 3 + message.at(start + 2)
            val isFrame = message.at(start) == 0x2E && end < message.size &&
                (start + 1 until end).sumOf { message.at(it) }.inv() and 0xFF == message.at(end)
            if (!isFrame) {
                start++
                continue
            }
            if (message.at(start + 1) == type && end > start + 3) return message.copyOfRange(start + 3, end)
            start = end + 1
        }
        return null
    }

    /** In halves of a degree; the steps next to 16 and 28 degrees stand for LO and HI */
    private fun celsius(raw: Int): Double = raw.coerceIn(LO, HI) / 2.0

    private fun ByteArray.at(index: Int): Int = this[index].toInt() and 0xFF
}
