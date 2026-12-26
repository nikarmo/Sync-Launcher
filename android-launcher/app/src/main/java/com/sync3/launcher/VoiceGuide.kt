package com.sync3.launcher

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

/**
 * Speaks the directions with the voice installed on the head unit and turns the music down meanwhile.
 * [onStatus] gets "ready", "no-language" or "no-engine" after each attempt.
 */
class VoiceGuide(private val activity: Activity, private val onStatus: (String) -> Unit) {

    private val main = Handler(Looper.getMainLooper())
    private var engine: TextToSpeech? = null
    private var isReady = false
    private var waiting: Pair<String, String>? = null
    private var lastId = 0
    private val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build()
    private var focusRequest: AudioFocusRequest? = null

    /** A newer direction replaces the one being spoken. */
    fun speak(text: String, language: String) {
        main.post {
            if (isReady) {
                say(text, language)
            } else {
                waiting = text to language
                if (engine == null) start()
            }
        }
    }

    fun stop() {
        main.post {
            waiting = null
            if (isReady) engine?.stop()
            releaseFocus()
        }
    }

    fun release() {
        waiting = null
        main.removeCallbacksAndMessages(null)
        shutDown()
    }

    /** A voice may get installed there, so the engine is started afresh next time. */
    fun openSettings(): Boolean {
        main.post { shutDown() }
        return listOf(
            "com.android.settings.TTS_SETTINGS",
            TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA,
            Settings.ACTION_SETTINGS
        ).any { action ->
            try {
                activity.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                true
            } catch (_: Exception) {
                false
            }
        }
    }

    private fun start() {
        var created: TextToSpeech? = null
        created = TextToSpeech(activity.applicationContext) { status ->
            // The answer can come before the constructor returns
            main.post {
                if (created !== engine) return@post
                if (status != TextToSpeech.SUCCESS) {
                    waiting = null
                    shutDown()
                    onStatus("no-engine")
                    return@post
                }
                isReady = true
                engine?.setAudioAttributes(attributes)
                engine?.setOnUtteranceProgressListener(listener)
                waiting?.let { (text, language) -> say(text, language) }
                waiting = null
            }
        }
        engine = created
    }

    private fun say(text: String, language: String) {
        val tts = engine ?: return
        val support = try {
            tts.setLanguage(Locale.forLanguageTag(language))
        } catch (_: Exception) {
            TextToSpeech.LANG_NOT_SUPPORTED
        }
        if (support < TextToSpeech.LANG_AVAILABLE) {
            // Tried again from the start next time: the voice may have been installed by then
            shutDown()
            onStatus("no-language")
            return
        }
        takeFocus()
        val id = (++lastId).toString()
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) == TextToSpeech.SUCCESS) {
            onStatus("ready")
        } else {
            shutDown()
            onStatus("no-engine")
        }
    }

    private val listener = object : UtteranceProgressListener() {
        override fun onStart(utteranceId: String) = Unit
        override fun onDone(utteranceId: String) = finished(utteranceId)
        override fun onStop(utteranceId: String, interrupted: Boolean) = finished(utteranceId)

        @Deprecated("Deprecated in Java")
        override fun onError(utteranceId: String) = finished(utteranceId)
        override fun onError(utteranceId: String, errorCode: Int) = finished(utteranceId)
    }

    /** The music comes back only after the newest message. */
    private fun finished(utteranceId: String) {
        main.post { if (utteranceId == lastId.toString()) releaseFocus() }
    }

    private fun shutDown() {
        isReady = false
        releaseFocus()
        try {
            engine?.shutdown()
        } catch (_: Exception) {
            // The engine is gone already
        }
        engine = null
    }

    private val audio get() = activity.getSystemService(Context.AUDIO_SERVICE) as? AudioManager

    @Suppress("DEPRECATION")
    private fun takeFocus() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val request = focusRequest
                ?: AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attributes)
                    .build()
                    .also { focusRequest = it }
            audio?.requestAudioFocus(request)
        } else {
            audio?.requestAudioFocus(
                null,
                AudioManager.STREAM_MUSIC,
                AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
            )
        }
    }

    @Suppress("DEPRECATION")
    private fun releaseFocus() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest?.let { audio?.abandonAudioFocusRequest(it) }
        } else {
            audio?.abandonAudioFocus(null)
        }
    }
}
