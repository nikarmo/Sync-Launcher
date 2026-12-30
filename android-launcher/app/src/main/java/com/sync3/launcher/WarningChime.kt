package com.sync3.launcher

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer

/** A short chime for car warnings. It is no music, so it is also heard while an open door mutes that. */
class WarningChime(private val context: Context) {
    private var player: MediaPlayer? = null

    fun play() {
        stop()
        val attributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        val session = (context.getSystemService(Context.AUDIO_SERVICE) as AudioManager).generateAudioSessionId()
        player = MediaPlayer.create(context, R.raw.warning_chime, attributes, session)?.apply {
            setOnCompletionListener { this@WarningChime.stop() }
            start()
        }
    }

    fun stop() {
        player?.release()
        player = null
    }
}
