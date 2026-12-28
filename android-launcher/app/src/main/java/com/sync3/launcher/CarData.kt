package com.sync3.launcher

/**
 * Reads messages of the `mcu_service` on QF001 head units, as seen in reports from a Focus with
 * the FORD-RZ CAN box. The outside temperature has not been seen in any of them yet.
 */
internal object CarData {
    private const val TEMPERATURE_OFF = 0x39

    data class Climate(
        val driverC: Double?,
        val passengerC: Double?,
        val fanSpeed: Int,
        val ac: Boolean,
        val power: Boolean
    )

    /** `29 8F` is 14.3 V */
    fun batteryVolts(message: ByteArray): Double? {
        if (message.size != 2 || message.at(0) != 0x29) return null
        return (message.at(1) / 10.0).takeIf { it in 6.0..17.0 }
    }

    /** `41`, then what the CAN box sent: `2E`, type, length, data, checksum */
    fun climate(message: ByteArray): Climate? {
        if (message.size < 9 || message.at(0) != 0x41 || message.at(1) != 0x2E || message.at(2) != 0x21) return null
        val length = message.at(3)
        if (message.size != length + 5) return null
        val sum = (2 until message.size - 1).sumOf { message.at(it) }
        if (sum.inv() and 0xFF != message.at(message.size - 1)) return null
        val state = message.at(4)
        // The other bits stay set when the climate is off, only the temperatures tell it
        val isOn = state and 0x80 != 0 && (message.at(6) != TEMPERATURE_OFF || message.at(7) != TEMPERATURE_OFF)
        return Climate(
            driverC = celsius(message.at(6)),
            passengerC = celsius(message.at(7)),
            fanSpeed = (message.at(5) and 0x0F).coerceAtMost(7),
            ac = isOn && state and 0x40 != 0,
            power = isOn
        )
    }

    /** In halves of a degree */
    private fun celsius(raw: Int): Double? = (raw / 2.0).takeIf { it in 16.0..28.0 }

    private fun ByteArray.at(index: Int): Int = this[index].toInt() and 0xFF
}
