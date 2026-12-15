package com.sync3.launcher

import android.service.notification.NotificationListenerService

/**
 * Required by Android's MediaSessionManager.getActiveSessions() so the Sync 3 Launcher
 * can read live Now Playing track metadata (title, artist, album art) and send transport
 * controls to Spotify, YouTube Music, Apple Music, Poweramp, VLC, and other media players.
 */
class Sync3MediaListenerService : NotificationListenerService()
