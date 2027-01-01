package com.sync3.launcher

import android.content.Context
import android.media.AudioManager
import android.media.session.PlaybackState
import android.os.SystemClock
import android.view.KeyEvent

/**
 * Pauses the music and mutes the sound when somebody opens a door. The sound comes back once all
 * doors are closed, and with [resumesMusic] the music too. The mute also silences what cannot be paused.
 * Main thread only.
 */
internal class DoorQuiet(private val activity: MainActivity) {
    @Volatile var isEnabled = false
    @Volatile var resumesMusic = false
    private var wasOpen = false
    /** Starts again what the open door has paused */
    private var resume: (() -> Unit)? = null
    private var pausedAtMs = 0L
    private val prefs = activity.getSharedPreferences("sync3_door_quiet", Context.MODE_PRIVATE)

    /** Kept on disk: the car may switch the head unit off while a door is still open */
    private var hasMuted: Boolean
        get() = prefs.getBoolean(KEY_MUTED, false)
        set(value) = prefs.edit().putBoolean(KEY_MUTED, value).apply()

    /** [doors] has the bits of [CarData.doors] */
    fun onDoors(doors: Int) {
        val isOpen = doors and DOORS != 0
        if (isOpen == wasOpen) return
        wasOpen = isOpen
        if (!isOpen) {
            restoreSound()
            resumeMusic()
        } else if (isEnabled) {
            pauseMusic()
            if (!activity.readSystemVolumeState().second) {
                hasMuted = true
                activity.setMusicMuted(true)
            }
        }
    }

    /** Also after a start of the launcher, when nobody is left to notice the closing */
    fun restoreSound() {
        if (wasOpen || !hasMuted) return
        hasMuted = false
        activity.setMusicMuted(false)
    }

    private fun pauseMusic() {
        val playing = playingApps()
        val wasRadioOn = RadioPlaybackService.pauseForNow()
        playing.forEach { it.transportControls.pause() }
        // Without the access to notifications the players are not known
        val audio = activity.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val usesKey = playing.isEmpty() && !wasRadioOn && audio.isMusicActive
        if (usesKey) activity.dispatchFallbackMediaKey(KeyEvent.KEYCODE_MEDIA_PAUSE)
        pausedAtMs = SystemClock.elapsedRealtime()
        resume = {
            if (wasRadioOn) RadioPlaybackService.resume()
            playing.forEach { it.transportControls.play() }
            if (usesKey) activity.dispatchFallbackMediaKey(KeyEvent.KEYCODE_MEDIA_PLAY)
        }
    }

    /** Not hours later, and not over something else that was started in the meantime */
    private fun resumeMusic() {
        val isRecent = SystemClock.elapsedRealtime() - pausedAtMs < RESUME_WITHIN_MS
        if (isEnabled && resumesMusic && isRecent && playingApps().isEmpty()) resume?.invoke()
        resume = null
    }

    private fun playingApps() =
        activity.mediaControllers().filter { it.playbackState?.state == PlaybackState.STATE_PLAYING }

    private companion object {
        const val KEY_MUTED = "muted"
        /** Without the trunk and the hood */
        const val DOORS = 0xF0
        const val RESUME_WITHIN_MS = 5 * 60 * 1000L
    }
}
