package com.sync3.launcher

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.nearby.Nearby
import com.google.android.gms.nearby.connection.ConnectionInfo
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback
import com.google.android.gms.nearby.connection.ConnectionOptions
import com.google.android.gms.nearby.connection.ConnectionResolution
import com.google.android.gms.nearby.connection.ConnectionType
import com.google.android.gms.nearby.connection.ConnectionsStatusCodes
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo
import com.google.android.gms.nearby.connection.DiscoveryOptions
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback
import com.google.android.gms.nearby.connection.Payload
import com.google.android.gms.nearby.connection.PayloadCallback
import com.google.android.gms.nearby.connection.PayloadTransferUpdate
import org.json.JSONObject

/** The phone's side: "Share → Sync Launcher" sends a link to the radio, see [ShareReceiver]. */
class ShareActivity : AppCompatActivity() {

    private class Radio(val id: String, val name: String)

    /** Holds this phone's own id and the secrets given by radios, by the radio's id. */
    private val prefs by lazy { getSharedPreferences("share_sender", Context.MODE_PRIVATE) }
    private val client by lazy { Nearby.getConnectionsClient(this) }
    private val handler = Handler(Looper.getMainLooper())
    private val radios = LinkedHashMap<String, Radio>()
    private var link = ""
    private var title = ""
    private var target: Radio? = null
    private var connectionToken = ByteArray(0)
    private var isDone = false

    private lateinit var status: TextView
    private lateinit var progress: ProgressBar
    private lateinit var choices: LinearLayout

    private val permissionQuestion =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
            if (ShareProtocol.missingPermissions(this).isEmpty()) search() else fail(R.string.share_no_permission)
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setTitle(R.string.share_title)
        buildView()

        val text = intent.getStringExtra(Intent.EXTRA_TEXT).orEmpty()
        link = LINK.find(text)?.value?.trimEnd('.', ',', ')', '"').orEmpty()
        title = intent.getStringExtra(Intent.EXTRA_SUBJECT)
            ?: intent.getStringExtra(Intent.EXTRA_TITLE)
            ?: text.replace(link, "").trim()
        val google = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(this)
        val missing = ShareProtocol.missingPermissions(this)
        when {
            link.isEmpty() -> fail(R.string.share_no_link)
            google != ConnectionResult.SUCCESS -> fail(R.string.share_no_google)
            missing.isEmpty() -> search()
            savedInstanceState == null -> permissionQuestion.launch(missing)
        }
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        client.stopDiscovery()
        client.stopAllEndpoints()
        super.onDestroy()
    }

    private fun search() {
        target = null
        radios.clear()
        choices.removeAllViews()
        say(getString(R.string.share_searching), busy = true)
        val options = DiscoveryOptions.Builder().setStrategy(ShareProtocol.STRATEGY).build()
        client.startDiscovery(ShareProtocol.SERVICE_ID, discovery, options).addOnFailureListener { e ->
            when ((e as? ApiException)?.statusCode) {
                ConnectionsStatusCodes.STATUS_ALREADY_DISCOVERING -> Unit
                ConnectionsStatusCodes.MISSING_SETTING_LOCATION_MUST_BE_ON -> fail(R.string.share_no_location)
                else -> {
                    ErrorLog.write("SHARE", "Search for the radio failed: $e")
                    fail(R.string.share_failed)
                }
            }
        }
        handler.postDelayed({
            if (target == null && radios.isEmpty()) say(getString(R.string.share_not_found), busy = true)
        }, NOT_FOUND_MS)
    }

    private val discovery = object : EndpointDiscoveryCallback() {
        override fun onEndpointFound(endpoint: String, info: DiscoveredEndpointInfo) {
            val about = ShareProtocol.parse(info.endpointInfo) ?: return
            val radio = Radio(about.optString("id"), about.optString("name"))
            if (target != null || radio.id.isEmpty()) return
            radios[endpoint] = radio
            // A radio that already knows this phone needs no tap
            if (prefs.contains(secretKey(radio))) connect(endpoint, radio) else showRadios()
        }

        override fun onEndpointLost(endpoint: String) {
            radios.remove(endpoint)
            if (target == null) showRadios()
        }
    }

    private fun showRadios() {
        choices.removeAllViews()
        radios.forEach { (endpoint, radio) ->
            addButton(radio.name) { connect(endpoint, radio) }
        }
        val text = if (radios.isEmpty()) R.string.share_searching else R.string.share_choose
        say(getString(text), busy = radios.isEmpty())
    }

    private fun connect(endpoint: String, radio: Radio) {
        target = radio
        choices.removeAllViews()
        client.stopDiscovery()
        say(getString(R.string.share_connecting, radio.name), busy = true)
        client.requestConnection(
            ShareProtocol.introduction(ShareProtocol.ownId(prefs)),
            endpoint,
            connection,
            ConnectionOptions.Builder().setConnectionType(ConnectionType.NON_DISRUPTIVE).build()
        ).addOnFailureListener { e ->
            ErrorLog.write("SHARE", "Connection to the radio failed: $e")
            if (target != null) fail(R.string.share_failed)
        }
    }

    private val connection = object : ConnectionLifecycleCallback() {
        override fun onConnectionInitiated(endpoint: String, info: ConnectionInfo) {
            val radio = target ?: return
            connectionToken = info.rawAuthenticationToken
            if (!prefs.contains(secretKey(radio))) {
                // A radio that does not ask for the code answers sooner than this
                handler.postDelayed({
                    if (target != null) say(getString(R.string.share_confirm, info.authenticationDigits), busy = true)
                }, SHOW_CODE_AFTER_MS)
            }
            client.acceptConnection(endpoint, messages)
        }

        override fun onConnectionResult(endpoint: String, result: ConnectionResolution) {
            if (target == null) return
            handler.removeCallbacksAndMessages(null)
            if (result.status.isSuccess) return
            val refused = result.status.statusCode == ConnectionsStatusCodes.STATUS_CONNECTION_REJECTED
            // The radio may have forgotten this phone, so the next try starts with a code again
            if (refused) target?.let { prefs.edit().remove(secretKey(it)).apply() }
            fail(if (refused) R.string.share_refused else R.string.share_failed)
        }

        override fun onDisconnected(endpoint: String) {
            if (target != null) fail(R.string.share_failed)
        }
    }

    private val messages = object : PayloadCallback() {
        override fun onPayloadReceived(endpoint: String, payload: Payload) {
            val radio = target ?: return
            val message = ShareProtocol.parse(payload.asBytes()) ?: return
            if (message.has("ok")) return onAnswer(message.optBoolean("ok"), radio)

            message.optString("secret").takeIf { it.isNotEmpty() }?.let {
                prefs.edit().putString(secretKey(radio), it).apply()
            }
            val secret = prefs.getString(secretKey(radio), null).orEmpty()
            if (secret.isEmpty()) return onAnswer(false, radio)
            val answer = JSONObject()
                .put("link", link)
                .put("title", title.take(200))
                .put("proof", ShareProtocol.proof(secret, connectionToken, link))
            client.sendPayload(endpoint, ShareProtocol.message(answer))
        }

        override fun onPayloadTransferUpdate(endpoint: String, update: PayloadTransferUpdate) = Unit
    }

    private fun onAnswer(ok: Boolean, radio: Radio) {
        if (!ok) {
            // The two no longer agree on the secret; a new id makes the radio ask for a code again
            prefs.edit().remove("id").remove(secretKey(radio)).apply()
            return fail(R.string.share_refused)
        }
        isDone = true
        client.stopAllEndpoints()
        say(getString(R.string.share_sent, radio.name), busy = false)
        handler.postDelayed({ finish() }, CLOSE_AFTER_MS)
    }

    private fun fail(message: Int) {
        if (isDone || isFinishing) return
        // Whatever ends because of this must not replace the message
        target = null
        handler.removeCallbacksAndMessages(null)
        client.stopDiscovery()
        client.stopAllEndpoints()
        say(getString(message), busy = false)
        choices.removeAllViews()
        if (link.isEmpty()) return
        addButton(getString(R.string.share_again)) {
            val missing = ShareProtocol.missingPermissions(this)
            if (missing.isEmpty()) search() else permissionQuestion.launch(missing)
        }
    }

    private fun secretKey(radio: Radio) = "secret:${radio.id}"

    private fun say(text: String, busy: Boolean) {
        status.text = text
        progress.visibility = if (busy) ProgressBar.VISIBLE else ProgressBar.GONE
    }

    private fun addButton(label: String, action: () -> Unit) {
        choices.addView(Button(this).apply {
            text = label
            isAllCaps = false
            setOnClickListener { action() }
        })
    }

    private fun buildView() {
        val space = (20 * resources.displayMetrics.density).toInt()
        status = TextView(this).apply { textSize = 17f }
        progress = ProgressBar(this)
        choices = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        setContentView(
            LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(space, space / 2, space, space)
                addView(status)
                addView(progress)
                addView(choices)
            },
            ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        )
    }

    private companion object {
        val LINK = Regex("https?://\\S+")
        const val NOT_FOUND_MS = 15_000L
        const val SHOW_CODE_AFTER_MS = 700L
        const val CLOSE_AFTER_MS = 1_800L
    }
}
