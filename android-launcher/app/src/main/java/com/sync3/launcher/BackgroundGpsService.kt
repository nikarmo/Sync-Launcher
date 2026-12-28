package com.sync3.launcher

import android.Manifest
import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.content.ContextCompat
import org.json.JSONObject

/**
 * Gives the page GPS positions while another app covers the launcher. A page that is not on screen
 * gets none of its own, so tunnels would go unnoticed under Android Auto or Waze.
 */
class BackgroundGpsService : Service() {
    private var isListening = false
    private val locationManager by lazy { getSystemService(Context.LOCATION_SERVICE) as LocationManager }

    private val locationListener = object : LocationListener {
        override fun onLocationChanged(location: Location) {
            if (isListening) onFix?.invoke(fixJson(location))
        }

        // Android 10 and older call these, and crash without them
        override fun onProviderEnabled(provider: String) = Unit
        override fun onProviderDisabled(provider: String) = Unit

        @Deprecated("Deprecated in Java")
        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) = Unit
    }

    private val screenReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) = update()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        running = this
        registerReceiver(
            screenReceiver,
            IntentFilter(Intent.ACTION_SCREEN_ON).apply { addAction(Intent.ACTION_SCREEN_OFF) }
        )
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        try {
            // Always first: Android ends the app when a started service does not do it
            startForeground(NOTIFICATION_ID, buildNotification())
            if (isWanted) update() else stopSelf()
        } catch (e: Exception) {
            ErrorLog.write("GPS", "Android refused GPS in the background", e)
            stopSelf()
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        if (running === this) running = null
        unregisterReceiver(screenReceiver)
        listen(false)
        super.onDestroy()
    }

    /** Nothing to dim with the screen off, and a phone would lose its battery. */
    private fun update() {
        val isScreenOn = (getSystemService(Context.POWER_SERVICE) as PowerManager).isInteractive
        listen(!isLauncherVisible && isScreenOn)
    }

    @SuppressLint("MissingPermission")
    private fun listen(wanted: Boolean) {
        if (wanted == isListening) return
        try {
            if (wanted) {
                locationManager.requestLocationUpdates(
                    LocationManager.GPS_PROVIDER, FIX_EVERY_MS, 0f, locationListener, Looper.getMainLooper()
                )
            } else {
                locationManager.removeUpdates(locationListener)
            }
            isListening = wanted
        } catch (e: Exception) {
            ErrorLog.write("GPS", "No GPS in the background", e)
        }
    }

    private fun buildNotification(): Notification {
        @Suppress("DEPRECATION")
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(
                NotificationChannel(CHANNEL_ID, getString(R.string.gps_channel_name), NotificationManager.IMPORTANCE_LOW)
            )
            Notification.Builder(this, CHANNEL_ID)
        } else {
            Notification.Builder(this).setPriority(Notification.PRIORITY_MIN)
        }
        return builder
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle(getString(R.string.gps_channel_name))
            .setContentIntent(
                PendingIntent.getActivity(
                    this,
                    0,
                    Intent(this, MainActivity::class.java),
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                )
            )
            .setShowWhen(false)
            .setOngoing(true)
            .build()
    }

    companion object {
        private const val CHANNEL_ID = "background_gps"
        private const val NOTIFICATION_ID = 4102
        private const val FIX_EVERY_MS = 1000L

        private var running: BackgroundGpsService? = null
        private var isWanted = false

        /** The page of the launcher; called on the main thread */
        var onFix: ((String) -> Unit)? = null

        var isLauncherVisible = true
            set(value) {
                field = value
                running?.update()
            }

        /** Only while the launcher is on screen: later Android would keep GPS away from the service. */
        fun start(context: Context) {
            isWanted = true
            if (running != null) return
            val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION)
            if (granted != PackageManager.PERMISSION_GRANTED) return
            try {
                ContextCompat.startForegroundService(context, Intent(context, BackgroundGpsService::class.java))
            } catch (e: Exception) {
                ErrorLog.write("GPS", "Android refused GPS in the background", e)
            }
        }

        fun stop() {
            isWanted = false
            running?.stopSelf()
        }

        /** The names used by the web Geolocation API */
        internal fun fixJson(location: Location): String = JSONObject()
            .put("timestamp", location.time)
            .put(
                "coords",
                JSONObject()
                    .put("latitude", location.latitude)
                    .put("longitude", location.longitude)
                    .put("accuracy", if (location.hasAccuracy()) location.accuracy.toDouble() else 999.0)
                    .put("speed", if (location.hasSpeed()) location.speed.toDouble() else JSONObject.NULL)
                    .put("heading", if (location.hasBearing()) location.bearing.toDouble() else JSONObject.NULL)
            )
            .toString()
    }
}
