package com.sync3.launcher

import android.bluetooth.BluetoothManager
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.nearby.Nearby
import com.google.android.gms.nearby.connection.AdvertisingOptions
import com.google.android.gms.nearby.connection.ConnectionInfo
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback
import com.google.android.gms.nearby.connection.ConnectionResolution
import com.google.android.gms.nearby.connection.ConnectionType
import com.google.android.gms.nearby.connection.ConnectionsStatusCodes
import com.google.android.gms.nearby.connection.Payload
import com.google.android.gms.nearby.connection.PayloadCallback
import com.google.android.gms.nearby.connection.PayloadTransferUpdate
import org.json.JSONObject
import java.security.MessageDigest

/**
 * The radio's side: waits for links from phones with this app, see [ShareActivity].
 * Create it with the activity and use it on the main thread.
 */
class ShareReceiver(
    private val activity: AppCompatActivity,
    private val tell: (event: String, json: String) -> Unit
) {
    private class Phone(val id: String, val name: String, val connectionToken: ByteArray)

    private val prefs by lazy { activity.getSharedPreferences("share_receiver", Context.MODE_PRIVATE) }
    private val client by lazy { Nearby.getConnectionsClient(activity.applicationContext) }
    private val handler = Handler(Looper.getMainLooper())
    private val connected = HashMap<String, Phone>()
    private var askingAbout: String? = null

    @Volatile
    private var pairingUntil = 0L

    @Volatile
    private var state = "off"

    private val permissionQuestion =
        activity.registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { start() }

    fun stateJson(): String = JSONObject()
        .put("state", state)
        .put("phones", phones().length())
        .put("askForCode", asksForCode())
        .put("waitsForPhone", isPairingOpen())
        .toString()

    fun setEnabled(enabled: Boolean) {
        prefs.edit().putBoolean("enabled", enabled).apply()
        if (enabled) {
            allowPairing()
        } else {
            stop()
            setState("off")
        }
    }

    /** Without the code a new phone is let in at once, but still only right after the driver asked for it. */
    fun setAskForCode(ask: Boolean) {
        prefs.edit().putBoolean("askForCode", ask).apply()
        setState(state)
    }

    /** New phones may ask only for a short time, so nobody in traffic can reach the screen. */
    fun allowPairing() {
        pairingUntil = SystemClock.elapsedRealtime() + PAIRING_MS
        setState(state)
        handler.postDelayed({ if (!isPairingOpen()) setState(state) }, PAIRING_MS + 100)
        val missing = ShareProtocol.missingPermissions(activity)
        if (missing.isEmpty()) start() else permissionQuestion.launch(missing)
    }

    fun forgetPhones() {
        prefs.edit().remove("phones").apply()
        setState(state)
    }

    fun start() {
        if (!prefs.getBoolean("enabled", false)) return
        if (ShareProtocol.missingPermissions(activity).isNotEmpty()) return setState("needs-permission")
        val google = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(activity)
        if (google != ConnectionResult.SUCCESS) return setState("no-google")

        // Classic Bluetooth would rename the radio for a while; it is left for radios without BLE
        val bluetooth = activity.getSystemService(BluetoothManager::class.java)?.adapter
        val options = AdvertisingOptions.Builder()
            .setStrategy(ShareProtocol.STRATEGY)
            .setLowPower(bluetooth?.isMultipleAdvertisementSupported == true)
            .setConnectionType(ConnectionType.NON_DISRUPTIVE)
            .build()
        client.startAdvertising(
            ShareProtocol.introduction(ShareProtocol.ownId(prefs)),
            ShareProtocol.SERVICE_ID,
            connection,
            options
        ).addOnSuccessListener {
            // Switched off before Android was ready
            if (prefs.getBoolean("enabled", false)) setState("ready") else client.stopAdvertising()
        }.addOnFailureListener { e ->
            when ((e as? ApiException)?.statusCode) {
                ConnectionsStatusCodes.STATUS_ALREADY_ADVERTISING -> setState("ready")
                ConnectionsStatusCodes.MISSING_SETTING_LOCATION_MUST_BE_ON -> setState("needs-location")
                else -> {
                    ErrorLog.write("SHARE", "Waiting for phones failed: $e")
                    setState("error")
                }
            }
        }
    }

    fun stop() {
        if (state == "off") return
        pairingUntil = 0
        handler.removeCallbacksAndMessages(null)
        client.stopAdvertising()
        client.stopAllEndpoints()
        connected.clear()
        endQuestion()
    }

    fun answerPairing(accept: Boolean) {
        val endpoint = askingAbout ?: return
        endQuestion()
        if (accept) client.acceptConnection(endpoint, messages) else client.rejectConnection(endpoint)
    }

    private val connection = object : ConnectionLifecycleCallback() {
        override fun onConnectionInitiated(endpoint: String, info: ConnectionInfo) {
            val about = ShareProtocol.parse(info.endpointInfo)
            val id = about?.optString("id").orEmpty()
            val name = about?.optString("name").orEmpty().ifEmpty { "Android" }
            val mayPair = askingAbout == null && isPairingOpen()
            when {
                id.isEmpty() -> client.rejectConnection(endpoint)
                phones().has(id) -> {
                    connected[endpoint] = Phone(id, name, info.rawAuthenticationToken)
                    client.acceptConnection(endpoint, messages)
                }
                mayPair && !asksForCode() -> {
                    // One phone for one "Add phone"
                    pairingUntil = 0
                    connected[endpoint] = Phone(id, name, info.rawAuthenticationToken)
                    client.acceptConnection(endpoint, messages)
                }
                mayPair -> {
                    connected[endpoint] = Phone(id, name, info.rawAuthenticationToken)
                    askingAbout = endpoint
                    tell(
                        PAIRING_EVENT,
                        JSONObject().put("name", name).put("code", info.authenticationDigits).toString()
                    )
                }
                else -> client.rejectConnection(endpoint)
            }
        }

        override fun onConnectionResult(endpoint: String, result: ConnectionResolution) {
            val phone = connected[endpoint] ?: return
            if (!result.status.isSuccess) {
                onDisconnected(endpoint)
                return setState(state)
            }
            val hello = JSONObject()
            if (!phones().has(phone.id)) {
                val secret = ShareProtocol.randomText(32)
                prefs.edit().putString("phones", phones().put(phone.id, secret).toString()).apply()
                pairingUntil = 0
                hello.put("secret", secret)
                setState(state)
            }
            client.sendPayload(endpoint, ShareProtocol.message(hello))
            handler.postDelayed({
                if (connected[endpoint] === phone) client.disconnectFromEndpoint(endpoint)
                if (connected[endpoint] === phone) connected.remove(endpoint)
            }, MESSAGE_WAIT_MS)
        }

        override fun onDisconnected(endpoint: String) {
            connected.remove(endpoint)
            if (askingAbout == endpoint) endQuestion()
        }
    }

    private val messages = object : PayloadCallback() {
        override fun onPayloadReceived(endpoint: String, payload: Payload) {
            val phone = connected[endpoint] ?: return
            val message = ShareProtocol.parse(payload.asBytes()) ?: return
            val link = message.optString("link")
            val secret = phones().optString(phone.id)
            val isGenuine = secret.isNotEmpty() && MessageDigest.isEqual(
                ShareProtocol.proof(secret, phone.connectionToken, link).toByteArray(),
                message.optString("proof").toByteArray()
            )
            val accepted = isGenuine && ShareProtocol.isWebLink(link)
            client.sendPayload(endpoint, ShareProtocol.message(JSONObject().put("ok", accepted)))
            if (!accepted) return
            tell(
                LINK_EVENT,
                JSONObject()
                    .put("url", link)
                    .put("title", message.optString("title").take(200))
                    .put("phone", phone.name)
                    .toString()
            )
        }

        override fun onPayloadTransferUpdate(endpoint: String, update: PayloadTransferUpdate) = Unit
    }

    private fun asksForCode() = prefs.getBoolean("askForCode", true)

    private fun isPairingOpen() = SystemClock.elapsedRealtime() < pairingUntil

    private fun phones(): JSONObject =
        ShareProtocol.parse(prefs.getString("phones", null)?.toByteArray()) ?: JSONObject()

    private fun endQuestion() {
        if (askingAbout == null) return
        askingAbout = null
        tell(PAIRING_EVENT, "null")
    }

    private fun setState(next: String) {
        state = next
        tell(STATE_EVENT, stateJson())
    }

    private companion object {
        const val PAIRING_MS = 3 * 60_000L
        const val MESSAGE_WAIT_MS = 20_000L
        const val STATE_EVENT = "sync3-android-share-state"
        const val PAIRING_EVENT = "sync3-android-share-pairing"
        const val LINK_EVENT = "sync3-android-shared-link"
    }
}
