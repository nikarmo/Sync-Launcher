package com.sync3.launcher

import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.net.URLDecoder
import java.security.SecureRandom
import java.util.concurrent.Executors

/**
 * A tiny web page of the radio for phones without this app. The phone gets its address from a QR code
 * and must be in the same network. The address has a random part, so only who saw the code can use it.
 */
class ShareWebPage(private val onLink: (String) -> Unit) {
    private var server: ServerSocket? = null
    private var secret = ""

    /** The page's address, or null when the radio is in no local network. */
    @Synchronized
    fun open(): String? {
        val address = localAddress() ?: return null.also { close() }
        val running = server?.takeIf { !it.isClosed && it.inetAddress == address }
        return url(running ?: start(address))
    }

    @Synchronized
    fun close() {
        server?.close()
        server = null
    }

    internal fun start(address: InetAddress): ServerSocket {
        close()
        val socket = ServerSocket()
        socket.bind(InetSocketAddress(address, 0), 8)
        val random = ByteArray(8).also { SecureRandom().nextBytes(it) }
        secret = random.joinToString("") { "%02x".format(it) }
        server = socket
        Thread({ serve(socket) }, "share-web-page").apply { isDaemon = true }.start()
        return socket
    }

    internal fun url(socket: ServerSocket) =
        "http://${socket.inetAddress.hostAddress}:${socket.localPort}/$secret"

    private fun serve(socket: ServerSocket) {
        val workers = Executors.newFixedThreadPool(3)
        try {
            while (true) {
                val phone = socket.accept()
                workers.execute {
                    try {
                        phone.use(::answer)
                    } catch (_: Exception) {
                        // The phone went away or sent nonsense
                    }
                }
            }
        } catch (_: Exception) {
            // Closed
        } finally {
            workers.shutdown()
        }
    }

    private fun answer(phone: Socket) {
        phone.soTimeout = 5_000
        val input = phone.getInputStream().buffered()
        val request = readHead(input) ?: return reply(phone, "400 Bad Request", "")
        val (method, path) = request.lineSequence().first().split(' ').let { it[0] to it.getOrElse(1) { "" } }
        if (path != "/$secret") return reply(phone, "404 Not Found", "")
        if (method != "POST") return reply(phone, "200 OK", page(null))

        val length = LENGTH.find(request)?.groupValues?.get(1)?.toIntOrNull() ?: 0
        if (length !in 1..MAX_BODY) return reply(phone, "413 Content Too Large", "")
        val body = ByteArray(length)
        var read = 0
        while (read < length) {
            val count = input.read(body, read, length - read)
            if (count < 0) return
            read += count
        }
        val text = String(body, Charsets.UTF_8).split('&')
            .firstOrNull { it.startsWith("link=") }
            ?.let { URLDecoder.decode(it.removePrefix("link="), "UTF-8") }
            .orEmpty()
        // Apps often copy a sentence together with the link
        val link = LINK.find(text)?.value
        reply(phone, "200 OK", page(if (link != null) SENT else NO_LINK))
        if (link != null) onLink(link)
    }

    /** Request line and headers, without the empty line after them. */
    private fun readHead(input: InputStream): String? {
        val head = ByteArrayOutputStream()
        while (head.size() < MAX_HEAD) {
            val next = input.read()
            if (next < 0) return null
            head.write(next)
            if (next == '\n'.code) {
                val text = head.toString("ISO-8859-1")
                if (text.endsWith("\r\n\r\n")) return text.trimEnd()
            }
        }
        return null
    }

    private fun reply(phone: Socket, status: String, html: String) {
        val body = html.toByteArray()
        val head = "HTTP/1.1 $status\r\n" +
            "Content-Type: text/html; charset=utf-8\r\n" +
            "Content-Length: ${body.size}\r\n" +
            "Cache-Control: no-store\r\n" +
            "Referrer-Policy: no-referrer\r\n" +
            "Connection: close\r\n\r\n"
        phone.getOutputStream().apply {
            write(head.toByteArray())
            write(body)
            flush()
        }
    }

    private fun page(message: String?) = """
        <!doctype html><html lang="pl"><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1"><title>Sync Launcher</title>
        <style>
        body{font:17px system-ui,sans-serif;margin:0;padding:24px;background:#0b1526;color:#fff}
        main{max-width:480px;margin:auto}h1{font-size:24px}p{color:#a9bbd2}
        textarea{box-sizing:border-box;width:100%;height:110px;padding:12px;font:inherit;border-radius:10px;border:1px solid #3a5478;background:#13233b;color:#fff}
        button{width:100%;margin-top:14px;padding:15px;font:inherit;font-weight:700;border:0;border-radius:10px;background:#1d74d8;color:#fff}
        .m{padding:12px;border-radius:10px;background:#1a3354;color:#fff}
        </style></head><body><main><h1>Wyślij na radio</h1>
        ${message?.let { "<p class=\"m\">$it</p>" }.orEmpty()}
        <p>W YouTube, Spotify lub innej aplikacji wybierz Udostępnij → Kopiuj link i wklej go tutaj.</p>
        <form method="post"><textarea name="link" placeholder="https://" autofocus required></textarea>
        <button>Wyślij</button></form></main></body></html>
    """.trimIndent()

    private companion object {
        const val MAX_HEAD = 16_384
        const val MAX_BODY = 8_192
        const val SENT = "Wysłane. Możesz wkleić następny link."
        const val NO_LINK = "Tu nie ma linku. Powinien zaczynać się od https://"
        val LENGTH = Regex("\r\ncontent-length: *(\\d{1,6})", RegexOption.IGNORE_CASE)
        val LINK = Regex("https?://[^\\s\"<>]+")

        /** The radio's own hotspot first, then the Wi-Fi it is connected to. */
        val NETWORKS = listOf("ap", "swlan", "softap", "wlan", "eth")

        fun localAddress(): InetAddress? = NetworkInterface.getNetworkInterfaces().toList()
            .filter { it.isUp && !it.isLoopback }
            .mapNotNull { network ->
                val rank = NETWORKS.indexOfFirst { network.name.startsWith(it) }
                val address = network.inetAddresses.toList().firstOrNull { it.address.size == 4 && it.isSiteLocalAddress }
                address?.takeIf { rank >= 0 }?.let { rank to it }
            }
            .minByOrNull { it.first }?.second
    }
}
