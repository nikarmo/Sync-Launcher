package com.sync3.launcher

import android.Manifest
import android.content.Context
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.os.Build
import android.util.Base64
import androidx.core.content.ContextCompat
import com.google.android.gms.nearby.connection.Payload
import com.google.android.gms.nearby.connection.Strategy
import org.json.JSONObject
import java.security.SecureRandom
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * What the phone and the radio agree on when a link is sent between two copies of this app.
 *
 * The first time the driver compares a code on both screens, unless the code is turned off, and the radio gives the phone a secret.
 * Later the phone proves that it knows the secret. The proof is tied to the one encrypted connection,
 * so it is of no use to anybody who overhears it.
 */
internal object ShareProtocol {
    const val SERVICE_ID = "com.sync3.launcher.share"

    /** The radio is the middle of the star, so several phones can use it. */
    val STRATEGY: Strategy = Strategy.P2P_STAR

    /** Android's limit for what a device tells about itself is 131 bytes. */
    private const val MAX_NAME = 20

    fun missingPermissions(context: Context): Array<String> {
        val needed = when {
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU -> listOf(
                Manifest.permission.BLUETOOTH_SCAN,
                Manifest.permission.BLUETOOTH_ADVERTISE,
                Manifest.permission.BLUETOOTH_CONNECT,
                Manifest.permission.NEARBY_WIFI_DEVICES
            )
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> listOf(
                Manifest.permission.BLUETOOTH_SCAN,
                Manifest.permission.BLUETOOTH_ADVERTISE,
                Manifest.permission.BLUETOOTH_CONNECT,
                Manifest.permission.ACCESS_COARSE_LOCATION,
                Manifest.permission.ACCESS_FINE_LOCATION
            )
            else -> listOf(
                Manifest.permission.ACCESS_COARSE_LOCATION,
                Manifest.permission.ACCESS_FINE_LOCATION
            )
        }
        return needed.filter {
            ContextCompat.checkSelfPermission(context, it) != PackageManager.PERMISSION_GRANTED
        }.toTypedArray()
    }

    fun randomText(bytes: Int): String = encode(ByteArray(bytes).also { SecureRandom().nextBytes(it) })

    /** A name for this copy of the app that stays the same between connections. */
    fun ownId(prefs: SharedPreferences): String =
        prefs.getString("id", null) ?: randomText(9).also { prefs.edit().putString("id", it).apply() }

    fun introduction(id: String): ByteArray =
        JSONObject().put("id", id).put("name", Build.MODEL.take(MAX_NAME)).toString().toByteArray()

    fun proof(secret: String, connectionToken: ByteArray, link: String): String {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(secret.toByteArray(), "HmacSHA256"))
        mac.update(connectionToken)
        return encode(mac.doFinal(link.toByteArray()))
    }

    fun message(json: JSONObject): Payload = Payload.fromBytes(json.toString().toByteArray())

    fun parse(bytes: ByteArray?): JSONObject? = try {
        bytes?.let { JSONObject(String(it)) }
    } catch (_: Exception) {
        null
    }

    fun isWebLink(link: String) = link.startsWith("https://") || link.startsWith("http://")

    private fun encode(bytes: ByteArray) =
        Base64.encodeToString(bytes, Base64.NO_WRAP or Base64.NO_PADDING or Base64.URL_SAFE)
}
