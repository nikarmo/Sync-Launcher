package com.sync3.launcher

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.net.ConnectivityManager
import android.net.Network
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import androidx.annotation.OptIn
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.Metadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.exoplayer.upstream.DefaultLoadErrorHandlingPolicy
import androidx.media3.extractor.metadata.icy.IcyInfo
import org.json.JSONArray
import org.json.JSONObject

/**
 * Plays internet radio outside the WebView, so it keeps going while Waze or another app is in
 * front. Its media session receives steering wheel keys: next / previous change the station.
 *
 * The session and notification use plain Android classes: media3-session crashes the whole app when
 * a system component sends a media key without naming itself (seen on Android 11).
 */
@OptIn(UnstableApi::class)
class RadioPlaybackService : Service() {

    private class Station(val id: String, val name: String, val streams: List<String>)

    private lateinit var player: ExoPlayer
    private lateinit var session: MediaSession
    private val handler = Handler(Looper.getMainLooper())

    private var stations: List<Station> = emptyList()
    private var stationIndex = -1
    /** Which stream (quality / mirror) is in use for every station. */
    private var streamIndexes = IntArray(0)
    private var songTitle = ""

    // Reconnect bookkeeping for the current listening session
    private var wantsToPlay = false
    private var pausedAtMs = 0L
    private var gaveUp = false
    private var hasPlayed = false
    private var retryCount = 0
    private var triedInRound = 0
    private var failingSinceMs = 0L
    private val stallTimeout = Runnable { onStreamFailed() }
    private val reconnect = Runnable { connect() }
    private var reconnectPending = false
    private var networkCallback: ConnectivityManager.NetworkCallback? = null

    override fun onCreate() {
        super.onCreate()
        val http = DefaultHttpDataSource.Factory()
            .setUserAgent("Sync3Launcher/1.0")
            .setConnectTimeoutMs(10_000)
            .setReadTimeoutMs(10_000)
        player = ExoPlayer.Builder(this)
            .setMediaSourceFactory(
                DefaultMediaSourceFactory(DefaultDataSource.Factory(this, http))
                    .setLoadErrorHandlingPolicy(DefaultLoadErrorHandlingPolicy(1))
            )
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(C.USAGE_MEDIA)
                    .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                    .build(),
                /* handleAudioFocus= */ true
            )
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build()
        player.volume = if (muted) 0f else 1f
        player.addListener(playerListener)

        createNotificationChannel()
        session = MediaSession(this, "sync3-radio").apply {
            setCallback(object : MediaSession.Callback() {
                override fun onPlay() = play()
                override fun onPause() = pause()
                override fun onStop() = pause()
                override fun onSkipToNext() = changeStation(1)
                override fun onSkipToPrevious() = changeStation(-1)
            }, handler)
            setSessionActivity(launcherIntent())
        }
        registerNetworkCallback()
        instance = this
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PLAY -> intent.getStringExtra(EXTRA_REQUEST)?.let { playRequest(it) }
            ACTION_TOGGLE -> if (wantsToPlay) pause() else play()
            ACTION_NEXT -> changeStation(1)
            ACTION_PREVIOUS -> changeStation(-1)
        }
        if (stations.isEmpty()) stopSelf()
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        if (instance === this) instance = null
        wantsToPlay = false
        handler.removeCallbacksAndMessages(null)
        networkCallback?.let {
            try {
                (getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager)
                    .unregisterNetworkCallback(it)
            } catch (_: Exception) {
                // Already gone
            }
        }
        stationIndex = -1
        publishState()
        session.release()
        player.release()
        super.onDestroy()
    }

    private fun playRequest(json: String) {
        try {
            val request = JSONObject(json)
            val list = request.getJSONArray("stations")
            stations = (0 until list.length()).map { i ->
                val item = list.getJSONObject(i)
                val streams = item.optJSONArray("streams") ?: JSONArray()
                Station(
                    id = item.getString("id"),
                    name = item.optString("name"),
                    streams = (0 until streams.length()).map { streams.getString(it) }
                )
            }.filter { it.streams.isNotEmpty() }
            streamIndexes = IntArray(stations.size)
            val index = stations.indexOfFirst { it.id == request.getString("stationId") }
            if (index < 0) return
            startStation(index)
            // The car's internet connection can take minutes to come back after ignition
            hasPlayed = request.optBoolean("afterIgnition")
        } catch (e: Exception) {
            ErrorLog.write("RADIO", "Bad play request", e)
        }
    }

    private fun play() {
        // Reconnects, to rejoin the live broadcast instead of continuing from where it was paused
        if (!wantsToPlay && stationIndex >= 0) startStation(stationIndex)
    }

    private fun pause() {
        // Also between reconnect attempts, when the player itself is already stopped
        if (wantsToPlay) {
            pausedAtMs = SystemClock.elapsedRealtime()
            rememberPlaying(this, false)
        }
        wantsToPlay = false
        handler.removeCallbacks(stallTimeout)
        cancelReconnect()
        player.pause()
        publishState()
    }

    private fun changeStation(step: Int) {
        if (stationIndex >= 0) startStation(Math.floorMod(stationIndex + step, stations.size))
    }

    private fun startStation(index: Int) {
        resetSession()
        stationIndex = index
        wantsToPlay = true
        rememberPlaying(this, true)
        connect()
        publishState()
    }

    private fun resetSession() {
        handler.removeCallbacks(stallTimeout)
        cancelReconnect()
        gaveUp = false
        hasPlayed = false
        retryCount = 0
        triedInRound = 0
        failingSinceMs = 0L
    }

    private fun scheduleReconnect(delayMs: Long) {
        reconnectPending = true
        handler.postDelayed(reconnect, delayMs)
    }

    private fun cancelReconnect() {
        reconnectPending = false
        handler.removeCallbacks(reconnect)
    }

    private fun connect() {
        cancelReconnect()
        val station = stations.getOrNull(stationIndex) ?: return
        if (!wantsToPlay) return
        songTitle = ""
        player.stop()
        player.setMediaItem(MediaItem.fromUri(station.streams[streamIndexes[stationIndex]]))
        player.prepare()
        player.play()
    }

    /** Tries the station's other streams first, then waits longer and longer between rounds. */
    private fun onStreamFailed() {
        handler.removeCallbacks(stallTimeout)
        if (!wantsToPlay || reconnectPending) return
        val station = stations.getOrNull(stationIndex) ?: return
        val now = SystemClock.elapsedRealtime()
        if (failingSinceMs == 0L) failingSinceMs = now
        streamIndexes[stationIndex] = (streamIndexes[stationIndex] + 1) % station.streams.size
        triedInRound += 1
        if (triedInRound < station.streams.size) {
            scheduleReconnect(0L)
        } else {
            triedInRound = 0
            val giveUpAfter = if (hasPlayed) GIVE_UP_AFTER_PLAYING_MS else GIVE_UP_NEVER_PLAYED_MS
            if (now - failingSinceMs >= giveUpAfter) {
                ErrorLog.write("RADIO", "Gave up on ${station.id}: ${player.playerError?.errorCodeName}")
                gaveUp = true
                wantsToPlay = false
                player.pause()
            } else {
                scheduleReconnect(RETRY_DELAYS_MS[retryCount.coerceAtMost(RETRY_DELAYS_MS.size - 1)])
                retryCount += 1
            }
        }
        publishState()
    }

    private val playerListener = object : Player.Listener {
        override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
            // For example another music app took over
            if (!playWhenReady && wantsToPlay) pause()
        }

        override fun onPlaybackStateChanged(playbackState: Int) {
            handler.removeCallbacks(stallTimeout)
            when (playbackState) {
                Player.STATE_BUFFERING -> handler.postDelayed(stallTimeout, STALL_TIMEOUT_MS)
                Player.STATE_READY -> {
                    hasPlayed = true
                    retryCount = 0
                    triedInRound = 0
                    failingSinceMs = 0L
                }
                // A live station has no end: the server closed the connection
                Player.STATE_ENDED -> onStreamFailed()
            }
            publishState()
        }

        override fun onPlayerError(error: PlaybackException) = onStreamFailed()

        override fun onMetadata(metadata: Metadata) {
            for (i in 0 until metadata.length()) {
                val song = (metadata.get(i) as? IcyInfo)?.title?.trim().orEmpty()
                if (song.length >= 3 && song != songTitle) {
                    songTitle = song
                    updateSession()
                }
            }
        }
    }

    private fun registerNetworkCallback() {
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                // Do not sit out the backoff once the network is back
                handler.post { if (reconnectPending) connect() }
            }
        }
        try {
            (getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager)
                .registerDefaultNetworkCallback(callback)
            networkCallback = callback
        } catch (_: Exception) {
            // Backoff alone still reconnects
        }
    }

    private fun currentStateJson(): String {
        val station = stations.getOrNull(stationIndex)
        val status = when {
            station == null -> "idle"
            gaveUp -> "error"
            !wantsToPlay -> "idle"
            player.playbackState == Player.STATE_READY -> "playing"
            else -> "connecting"
        }
        return JSONObject().apply {
            put("status", status)
            put("stationId", station?.id ?: "")
            put("streamUrl", station?.streams?.getOrNull(streamIndexes.getOrElse(stationIndex) { 0 }) ?: "")
        }.toString()
    }

    /** Shows the station to the system, so steering wheel keys and the notification work. */
    private fun updateSession() {
        val station = stations.getOrNull(stationIndex) ?: return
        val state = when {
            gaveUp -> PlaybackState.STATE_ERROR
            !wantsToPlay -> PlaybackState.STATE_PAUSED
            player.playbackState == Player.STATE_READY -> PlaybackState.STATE_PLAYING
            else -> PlaybackState.STATE_BUFFERING
        }
        session.setPlaybackState(
            PlaybackState.Builder()
                .setActions(
                    PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or
                        PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_STOP or
                        PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS
                )
                .setState(state, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
                .build()
        )
        session.setMetadata(
            MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, songTitle.ifEmpty { station.name })
                .putString(MediaMetadata.METADATA_KEY_ARTIST, if (songTitle.isEmpty()) "" else station.name)
                .build()
        )
        session.isActive = true
        // Stays in the foreground also when paused or reconnecting: Android 12+ would not let the
        // radio return to it while another app is in front
        try {
            startForeground(NOTIFICATION_ID, buildNotification(station))
        } catch (e: Exception) {
            ErrorLog.write("RADIO", "Android refused background playback", e)
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(
            NotificationChannel(
                CHANNEL_ID,
                getString(R.string.radio_channel_name),
                NotificationManager.IMPORTANCE_LOW
            )
        )
    }

    private fun buildNotification(station: Station): Notification {
        @Suppress("DEPRECATION")
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            Notification.Builder(this)
        }
        val toggleIcon =
            if (wantsToPlay) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play
        return builder
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(songTitle.ifEmpty { station.name })
            .setContentText(if (songTitle.isEmpty()) "" else station.name)
            .setContentIntent(launcherIntent())
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setShowWhen(false)
            .addAction(action(android.R.drawable.ic_media_previous, "Previous", ACTION_PREVIOUS))
            .addAction(action(toggleIcon, "Play / pause", ACTION_TOGGLE))
            .addAction(action(android.R.drawable.ic_media_next, "Next", ACTION_NEXT))
            .setStyle(
                Notification.MediaStyle()
                    .setMediaSession(session.sessionToken)
                    .setShowActionsInCompactView(0, 1, 2)
            )
            .build()
    }

    @Suppress("DEPRECATION")
    private fun action(icon: Int, title: String, command: String): Notification.Action =
        Notification.Action.Builder(
            icon,
            title,
            PendingIntent.getService(
                this,
                0,
                Intent(this, RadioPlaybackService::class.java).setAction(command),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
            )
        ).build()

    private fun launcherIntent(): PendingIntent = PendingIntent.getActivity(
        this,
        0,
        Intent(this, MainActivity::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )

    private fun publishState() {
        val json = currentStateJson()
        if (json == lastStateJson) return
        lastStateJson = json
        updateSession()
        onStateChanged?.invoke(json)
    }

    companion object {
        private const val ACTION_PLAY = "com.sync3.launcher.action.PLAY_RADIO"
        private const val ACTION_TOGGLE = "com.sync3.launcher.action.TOGGLE_RADIO"
        private const val ACTION_NEXT = "com.sync3.launcher.action.NEXT_STATION"
        private const val ACTION_PREVIOUS = "com.sync3.launcher.action.PREVIOUS_STATION"
        private const val CHANNEL_ID = "radio"
        private const val NOTIFICATION_ID = 7001
        private const val EXTRA_REQUEST = "request"
        private const val IDLE_STATE = "{\"status\":\"idle\",\"stationId\":\"\",\"streamUrl\":\"\"}"

        private const val STALL_TIMEOUT_MS = 20_000L
        private val RETRY_DELAYS_MS = longArrayOf(3_000, 5_000, 10_000, 15_000, 30_000)
        private const val GIVE_UP_AFTER_PLAYING_MS = 10 * 60_000L
        private const val GIVE_UP_NEVER_PLAYED_MS = 2 * 60_000L
        private const val CAR_OFF_PAUSE_MS = 5_000L
        private const val KEY_PLAYING = "playing"
        private const val KEY_RESUME_ENABLED = "resume_enabled"

        // All of this is touched on the main thread only, except the readable state
        private var instance: RadioPlaybackService? = null
        private var muted = false
        @Volatile var lastStateJson: String = IDLE_STATE
            private set
        var onStateChanged: ((String) -> Unit)? = null

        /** [requestJson]: {stationId, stations: [{id, name, streams: [url, ...]}]} */
        fun play(context: Context, requestJson: String) {
            val running = instance
            if (running != null) {
                running.playRequest(requestJson)
                return
            }
            try {
                context.startService(
                    Intent(context, RadioPlaybackService::class.java)
                        .setAction(ACTION_PLAY)
                        .putExtra(EXTRA_REQUEST, requestJson)
                )
            } catch (e: Exception) {
                ErrorLog.write("RADIO", "Could not start the radio service", e)
                val station = try { JSONObject(requestJson).optString("stationId") } catch (_: Exception) { "" }
                onStateChanged?.invoke(
                    JSONObject().put("status", "error").put("stationId", station).put("streamUrl", "").toString()
                )
            }
        }

        fun pause() {
            instance?.pause()
        }

        /** Not the driver's own pause: the radio still comes back with the next start of the car. */
        fun pauseForNow(): Boolean {
            val service = instance?.takeIf { it.wantsToPlay } ?: return false
            service.pause()
            rememberPlaying(service, true)
            return true
        }

        fun resume() {
            instance?.play()
        }

        /** Gives up the media session too, so steering wheel keys go to the newly chosen player. */
        fun stop() {
            val service = instance ?: return
            rememberPlaying(service, false)
            instance = null // A play request from now on must start a fresh service
            service.wantsToPlay = false
            service.resetSession()
            service.player.stop()
            service.stationIndex = -1
            service.publishState()
            service.session.isActive = false
            service.stopSelf()
        }

        /** Some head units pause playback themselves just before switching off; that is not the driver. */
        fun onCarOff() {
            val service = instance ?: return
            val pausedNow = service.pausedAtMs > 0L &&
                SystemClock.elapsedRealtime() - service.pausedAtMs < CAR_OFF_PAUSE_MS
            if (pausedNow) rememberPlaying(service, true)
        }

        /** The radio was on when the car was switched off, and the driver wants it back. */
        fun shouldResume(context: Context): Boolean = prefs(context).let {
            it.getBoolean(KEY_RESUME_ENABLED, true) && it.getBoolean(KEY_PLAYING, false)
        }

        fun setResumeEnabled(context: Context, enabled: Boolean) {
            prefs(context).edit().putBoolean(KEY_RESUME_ENABLED, enabled).apply()
        }

        private fun rememberPlaying(context: Context, playing: Boolean) {
            prefs(context).edit().putBoolean(KEY_PLAYING, playing).apply()
        }

        private fun prefs(context: Context) =
            context.getSharedPreferences("sync3_radio", Context.MODE_PRIVATE)

        fun setMuted(value: Boolean) {
            muted = value
            instance?.player?.volume = if (value) 0f else 1f
        }
    }
}
