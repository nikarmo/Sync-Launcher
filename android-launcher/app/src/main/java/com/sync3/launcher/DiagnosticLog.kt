package com.sync3.launcher

/** Newest events of the diagnostic listening. An event repeated without a change only gets a counter. */
class DiagnosticLog(private val maxEntries: Int = 2000) {
    private class Entry(val key: String, val message: String, val time: String) {
        var count = 1
        var lastTime = time

        override fun toString() = "[$time] $message" + if (count > 1) " (x$count, last $lastTime)" else ""
    }

    private val entries = ArrayDeque<Entry>()
    private val lastByKey = HashMap<String, Entry>()

    val size: Int @Synchronized get() = entries.size

    /** Line such as `[12:00:01.000] [LIVE] some.action | value=1` */
    @Synchronized
    fun add(line: String) {
        val time = line.substringBefore("] ").removePrefix("[")
        val message = line.substringAfter("] ")
        val key = message.substringBefore(" | ").substringBefore(": ")
        val last = lastByKey[key]
        // Start and stop of the listening divide the log, so each is kept
        if (last != null && last.message == message && !message.startsWith("[SNIFFER]")) {
            last.count++
            last.lastTime = time
            return
        }
        val entry = Entry(key, message, time)
        entries.addFirst(entry)
        lastByKey[key] = entry
        if (entries.size > maxEntries) {
            val dropped = entries.removeLast()
            if (lastByKey[dropped.key] === dropped) lastByKey.remove(dropped.key)
        }
    }

    @Synchronized
    fun newest(limit: Int = maxEntries): List<String> = entries.take(limit).map { it.toString() }

    @Synchronized
    fun clear() {
        entries.clear()
        lastByKey.clear()
    }
}
