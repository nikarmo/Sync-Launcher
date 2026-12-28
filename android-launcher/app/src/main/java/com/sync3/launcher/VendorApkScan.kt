package com.sync3.launcher

import android.content.Context
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.zip.ZipFile

/** Broadcast actions, services and method names found in the code of a head unit's own app. */
class VendorApkScan(
    val packageName: String,
    val sourcePath: String,
    val error: String?,
    val actions: List<String>,
    val aidl: List<String>,
    val signals: List<String>
) {
    companion object {
        private val MAIN_PACKAGES = listOf("com.qf.vehicle", "com.qf.bluetooth", "com.qf.framework")

        /** The three apps that know most about the car, then the maker's other ones */
        fun packages(context: Context): List<String> {
            val others = try {
                context.packageManager.getInstalledPackages(0)
                    .map { it.packageName }
                    .filter { it.startsWith("com.qf.") || it.startsWith("com.xl.") }
                    .sorted()
            } catch (_: Exception) {
                emptyList()
            }
            return (MAIN_PACKAGES + others).distinct().take(MAX_PACKAGES)
        }

        /** Change it when the search below changes, so that old results are not used */
        private const val CACHE_FORMAT = 2
        private const val MAX_PACKAGES = 14
        private const val MAX_ACTIONS = 90
        private const val MAX_AIDL = 45
        private const val MAX_SIGNALS = 110

        private val actionRegex = Regex(
            "^(com\\.(qf|goc|goodocom|carsyso|canbus|syu|tw|microntek|ts|xyauto|car|android\\.bluetooth)\\.[A-Za-z0-9_.$:-]{3,95}|[a-z][a-z0-9_]*(\\.[a-z0-9_]+)+\\.(action|ACTION|broadcast|BROADCAST)[A-Za-z0-9_.-]{1,65})$"
        )
        private val aidlRegex = Regex(
            "^(com\\.(qf|goc|goodocom|carsyso)\\.[A-Za-z0-9_.$]*(I[A-Z][A-Za-z0-9_]+|Service|Stub|Callback|Listener|Manager|Provider|Aidl|aidl)[A-Za-z0-9_.$]*)$"
        )
        private val signalRegex = Regex(
            "(outTemp|out_temp|EnvTemp|env_temp|EnviromentTemp|airInfo|acInfo|climate|canbox|raise|getTemp|setTemp|DriverTemp|PassengerTemp|LeftTemp|RightTemp|btBattery|BatteryLevel|getBattery|SignalStrength|getSignal|hfp|transfer|switchVoice|switchAudio|phoneVoice|carVoice|voiceChannel|privateMode|speaker|gocsdk|TechBT|BtMain|VehicleService|MiscService|setVolume|getVolume|isMute|setMute|AT\\+|uiMode|ui_mode|nightMode|night_mode|darkMode|dark_mode|dayNight)",
            RegexOption.IGNORE_CASE
        )

        /** Takes seconds on a head unit, so the result is kept until the app changes. Not for the main thread. */
        fun of(context: Context, packageName: String): VendorApkScan {
            var path = ""
            return try {
                path = context.packageManager.getApplicationInfo(packageName, 0).sourceDir.orEmpty()
                if (path.isBlank()) return failed(packageName, "", "no sourceDir")
                val apk = File(path)
                val key = "$CACHE_FORMAT|${Build.DISPLAY}|$path|${apk.length()}|${apk.lastModified()}"
                val cacheFile = File(context.cacheDir, "apk-scan-$packageName.json")
                readCache(cacheFile, key, packageName, path)
                    ?: search(packageName, path).also { writeCache(cacheFile, key, it) }
            } catch (e: Exception) {
                failed(packageName, path, "${e.javaClass.simpleName}: ${e.message}")
            }
        }

        private fun failed(packageName: String, path: String, error: String) =
            VendorApkScan(packageName, path, error, emptyList(), emptyList(), emptyList())

        private fun readCache(file: File, key: String, packageName: String, path: String): VendorApkScan? = try {
            val json = JSONObject(file.readText())
            fun list(name: String) = json.getJSONArray(name).let { array -> List(array.length()) { array.getString(it) } }
            if (json.getString("key") != key) null
            else VendorApkScan(packageName, path, null, list("actions"), list("aidl"), list("signals"))
        } catch (_: Exception) {
            null
        }

        private fun writeCache(file: File, key: String, scan: VendorApkScan) {
            try {
                file.writeText(
                    JSONObject()
                        .put("key", key)
                        .put("actions", JSONArray(scan.actions))
                        .put("aidl", JSONArray(scan.aidl))
                        .put("signals", JSONArray(scan.signals))
                        .toString()
                )
            } catch (_: Exception) {
                // The next scan will just take longer
            }
        }

        private fun search(packageName: String, path: String): VendorApkScan {
            val actions = linkedSetOf<String>()
            val aidl = linkedSetOf<String>()
            val signals = linkedSetOf<String>()

            fun check(text: String) {
                when {
                    aidl.size < MAX_AIDL && aidlRegex.matches(text) -> aidl.add(text)
                    actions.size < MAX_ACTIONS && actionRegex.matches(text) && !text.endsWith(".class") ->
                        actions.add(text)
                    signals.size < MAX_SIGNALS && text.length <= 72 && !text.startsWith("http") &&
                        !text.contains('/') && !text.endsWith(".java") && !text.contains("array_") && signalRegex.containsMatchIn(text) -> signals.add(text)
                }
            }

            ZipFile(path).use { zip ->
                zip.entries().asSequence()
                    .filter { it.name.startsWith("classes") && it.name.endsWith(".dex") && it.size <= 14_000_000L }
                    .take(5)
                    .forEach { entry -> forEachText(zip.getInputStream(entry).use { it.readBytes() }, ::check) }
            }
            return VendorApkScan(packageName, path, null, actions.toList(), aidl.toList(), signals.toList())
        }

        /** Printable texts without spaces, leaving out type names such as `Ljava/lang/String;` */
        internal fun forEachText(bytes: ByteArray, action: (String) -> Unit) {
            var start = 0
            var hasSpace = false
            for (i in bytes.indices) {
                val byte = bytes[i].toInt()
                if (byte in 32..126) {
                    if (byte == ' '.code) hasSpace = true
                    continue
                }
                val length = i - start
                if (!hasSpace && length in 5..135) {
                    val first = bytes[start].toInt()
                    if (first != 'L'.code && first != '['.code) {
                        action(String(bytes, start, length, Charsets.US_ASCII))
                    }
                }
                start = i + 1
                hasSpace = false
            }
        }
    }
}
