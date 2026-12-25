package com.sync3.launcher

import android.app.Activity
import android.app.role.RoleManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity

/** Asks Android to open this launcher with the Home key and after start. Create it with the activity. */
class HomeRole(private val activity: AppCompatActivity) {

    private var askedAt = 0L

    private val question =
        activity.registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            // After "don't ask again" Android refuses at once, without showing anything
            val shownToDriver = SystemClock.elapsedRealtime() - askedAt > REFUSED_UNSEEN_MS
            if (result.resultCode != Activity.RESULT_OK && !shownToDriver) openChoice()
        }

    /** Must run on the main thread. */
    fun request() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && !isDefault(activity)) {
            val roles = activity.getSystemService(RoleManager::class.java)
            if (roles?.isRoleAvailable(RoleManager.ROLE_HOME) == true) {
                try {
                    askedAt = SystemClock.elapsedRealtime()
                    question.launch(roles.createRequestRoleIntent(RoleManager.ROLE_HOME))
                    return
                } catch (e: Exception) {
                    ErrorLog.write("HOME", "Role question failed: $e")
                }
            }
        }
        openChoice()
    }

    /** Head units often come with a cut-down Settings app, so there are several ways to the list. */
    private fun openChoice() {
        val opened = listOf(
            Intent(Settings.ACTION_HOME_SETTINGS),
            Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS),
            Intent.createChooser(homeIntent(), activity.getString(R.string.app_name))
        ).any { intent ->
            try {
                activity.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                true
            } catch (_: Exception) {
                false
            }
        }
        if (!opened) ErrorLog.write("HOME", "No screen for choosing the launcher")
    }

    companion object {
        private const val REFUSED_UNSEEN_MS = 500L

        private fun homeIntent() = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)

        fun isDefault(context: Context): Boolean =
            context.packageManager
                .resolveActivity(homeIntent(), PackageManager.MATCH_DEFAULT_ONLY)
                ?.activityInfo?.packageName == context.packageName
    }
}
