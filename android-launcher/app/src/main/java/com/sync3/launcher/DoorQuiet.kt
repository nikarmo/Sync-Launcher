package com.sync3.launcher

import android.content.Context
import android.media.AudioManager
import android.media.session.PlaybackState
import android.view.KeyEvent

/**
 * Pauses the music and mutes the sound when somebody opens a door. The sound comes back once all
 * doors are closed; the music stays paused. The mute also silences what cannot be paused.
 * Main thread only.
 */
internal class DoorQuiet(private val activity: MainActivity) {
    @Volatile var isEnabled = false
    private var wasOpen = false
    private val prefs = activity.getSharedPreferences("sync3_door_quiet", Context.MODE_PRIVATE)

    /** Kept on disk: the car may switch the head unit off while a door is still open */
    private var hasMuted: Boolean
        get() = prefs.getBoolean(KEY_MUTED, false)
        set(value) = prefs.edit().putBoolean(KEY_MUTED, value).apply()

    /** [doors] has the bits of [CarData.doors] */
    fun onDoors(doors: Int) {
        val isOpen = doors and TRUNK.inv() != 0
        if (isOpen == wasOpen) return
        wasOpen = isOpen
        if (!isOpen) {
            restoreSound()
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
        RadioPlaybackService.pauseForNow()
        val playing = activity.mediaControllers().filter { it.playbackState?.state == PlaybackState.STATE_PLAYING }
        playing.forEach { it.transportControls.pause() }
        val audio = activity.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        // Without the access to notifications the players are not known
        if (playing.isEmpty() && audio.isMusicActive) activity.dispatchFallbackMediaKey(KeyEvent.KEYCODE_MEDIA_PAUSE)
    }

    private companion object {
        const val KEY_MUTED = "muted"
        const val TRUNK = 0x08
    }
}
