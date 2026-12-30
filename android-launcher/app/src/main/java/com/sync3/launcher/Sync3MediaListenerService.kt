package com.sync3.launcher

import android.service.notification.NotificationListenerService

/**
 * Required by Android's MediaSessionManager.getActiveSessions() so the Sync Launcher
 * can read live Now Playing track metadata (title, artist, album art) and send transport
 * controls to Spotify, YouTube Music, Apple Music, Poweramp, VLC, and other media players.
 * It also finds the button that ends a navigation, for [AppQuitter].
 */
class Sync3MediaListenerService : NotificationListenerService() {
    override fun onListenerConnected() {
        connected = this
    }

    override fun onListenerDisconnected() {
        connected = null
    }

    override fun onDestroy() {
        connected = null
        super.onDestroy()
    }

    companion object {
        /** Null without the access to notifications */
        @Volatile
        var connected: Sync3MediaListenerService? = null
            private set
    }
}
