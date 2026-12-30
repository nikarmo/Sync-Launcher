package com.sync3.launcher

import android.os.Binder
import android.os.IBinder
import android.os.IInterface
import android.os.Parcel
import java.lang.reflect.InvocationTargetException
import java.lang.reflect.Method
import java.lang.reflect.Proxy
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Listens to what a head unit's own service tells its apps, such as raw data from the car.
 * It only listens, except for [call], which makes phone calls: nothing is ever sent to the car. The service's classes are not known when
 * building, so its methods are found by name.
 */
class VendorListener(
    val serviceName: String,
    private val registerMethod: String,
    private val removeMethod: String,
    /** Told after every message, the way Android's own location service works */
    private val finishedMethod: String?,
    private val packageName: String,
    /** Names and numbers of callers do not belong in a report */
    private val hideTexts: Boolean,
    /** Whether to log every message; the summary has them anyway */
    private val logsMessages: () -> Boolean = { true },
    private val onBytes: (ByteArray) -> Unit = {},
    /** Told the name of every message */
    private val onMessage: (String) -> Unit = {},
    private val log: (String) -> Unit
) {
    private class Kind {
        var count = 0
        var lastLoggedMs = 0L
        var last = ""
        /** With the time each one came last */
        val values = LinkedHashMap<String, String>()
    }

    private val kinds = LinkedHashMap<String, Kind>()
    private var boundTo: IBinder? = null
    private var service: Any? = null
    private var listener: Any? = null
    private var callbacks: Map<Int, Method> = emptyMap()

    @Synchronized
    fun start(binder: IBinder?, loadClass: (String) -> Class<*>?) {
        if (binder == null || (listener != null && boundTo?.isBinderAlive == true)) return
        try {
            val stub = loadClass("${binder.interfaceDescriptor}\$Stub") ?: return log("no interface")
            val found = stub.getMethod("asInterface", IBinder::class.java).invoke(null, binder) ?: return log("no service")
            val register = method(found, registerMethod) ?: return log("no $registerMethod")
            val type = register.parameterTypes.first { it.isInterface }
            callbacks = findCallbacks(type)
            val created = createListener(type)
            boundTo = binder
            service = found
            listener = created
            register.invoke(found, *arguments(register, created))
            log("listening, " + type.declaredMethods.joinToString { m ->
                "${m.name}(${m.parameterTypes.joinToString(",") { it.simpleName }})"
            })
        } catch (e: Exception) {
            service = null
            listener = null
            log("cannot listen: ${reason(e)}")
        }
    }

    @Synchronized
    fun stop() {
        val from = service ?: return
        val registered = listener ?: return
        service = null
        listener = null
        try {
            method(from, removeMethod)?.let { it.invoke(from, *arguments(it, registered)) }
        } catch (e: Exception) {
            log("cannot stop: ${reason(e)}")
        }
    }

    /** Asks the service to do something. False when it is not there or refuses. */
    fun call(name: String, vararg arguments: Any): Boolean {
        val target = synchronized(this) { service } ?: return false
        return try {
            target.javaClass.methods
                .first { it.name == name && it.parameterTypes.size == arguments.size }
                .invoke(target, *arguments)
            true
        } catch (e: Exception) {
            log("$name did not work: ${reason(e)}")
            false
        }
    }

    /** Every kind of message with its latest different values, which is what decoding them needs */
    @Synchronized
    fun summary(): List<String> = kinds.map { (name, kind) ->
        "$serviceName $name x${kind.count}\n" + kind.values.entries.joinToString("\n") { (value, time) -> "    $value $time" }
    }

    @Synchronized
    fun clear() = kinds.clear()

    private fun createListener(type: Class<*>): Any {
        val binder = object : Binder() {
            override fun onTransact(code: Int, data: Parcel, reply: Parcel?, flags: Int): Boolean {
                if (code !in FIRST_CALL_TRANSACTION..LAST_CALL_TRANSACTION) return super.onTransact(code, data, reply, flags)
                try {
                    data.enforceInterface(type.name)
                    received(code, data)
                } catch (e: Exception) {
                    log("unreadable message $code: ${reason(e)}")
                }
                reply?.writeNoException()
                return true
            }
        }
        val proxy = Proxy.newProxyInstance(type.classLoader ?: javaClass.classLoader, arrayOf(type)) { self, method, args ->
            when (method.name) {
                "asBinder" -> binder
                "hashCode" -> System.identityHashCode(self)
                "equals" -> self === args?.firstOrNull()
                "toString" -> "VendorListener($serviceName)"
                else -> null
            }
        }
        binder.attachInterface(proxy as IInterface, type.name)
        return proxy
    }

    private fun received(code: Int, data: Parcel) {
        val callback = callbacks[code]
        val name = StringBuilder(callback?.name ?: "message$code")
        val value = if (callback != null) {
            callback.parameterTypes.joinToString(", ") { type -> readArgument(type, data, name) }
        } else {
            generateSequence { if (data.dataAvail() >= 4) data.readInt() else null }
                .take(64).joinToString(" ") { "%08X".format(it) }
        }
        remember(name.toString(), value)
        callback?.let { onMessage(it.name) }

        val (from, to) = synchronized(this) { service to listener }
        if (finishedMethod == null || from == null || to == null) return
        try {
            method(from, finishedMethod)?.let { it.invoke(from, *arguments(it, to)) }
        } catch (_: Exception) {
            // The next message will say the same
        }
    }

    /** Also makes the name of the message more precise, e.g. with the number of the command */
    private fun readArgument(type: Class<*>, data: Parcel, name: StringBuilder): String = when (type) {
        Byte::class.javaPrimitiveType -> hex(data.readByte()).also { name.append(' ').append(it) }
        ByteArray::class.java -> data.createByteArray().let { bytes ->
            bytes?.let(onBytes)
            // The start tells the kind: command, protocol and type, or only a command before a value
            bytes?.take(if (bytes.size > 3) 3 else 1)?.forEach { name.append('.').append(hex(it)) }
            // `41 2E 7D` is a family of its own: the speed there would push the doors out of the summary
            if (bytes != null && bytes.size > 4 && bytes[2] == 0x7D.toByte()) name.append('.').append(hex(bytes[4]))
            bytes?.take(MAX_BYTES)?.joinToString(" ", "[", "]") { hex(it) } ?: "null"
        }
        Int::class.javaPrimitiveType -> data.readInt().toString()
        Long::class.javaPrimitiveType -> data.readLong().toString()
        Float::class.javaPrimitiveType -> data.readFloat().toString()
        Boolean::class.javaPrimitiveType -> (data.readInt() != 0).toString()
        String::class.java -> data.readString().let { text ->
            if (hideTexts && !text.isNullOrEmpty()) "text(${text.length})" else "\"${text?.take(80)}\""
        }
        else -> "${type.simpleName}(${data.dataAvail()} bytes)".also { data.setDataPosition(data.dataSize()) }
    }

    private fun remember(name: String, value: String) {
        val now = System.currentTimeMillis()
        val isNew = synchronized(this) {
            val kind = kinds[name] ?: if (kinds.size < MAX_KINDS) Kind().also { kinds[name] = it } else return
            kind.count++
            kind.values.remove(value)
            if (kind.values.size >= MAX_VALUES) kind.values.remove(kind.values.keys.first())
            kind.values[value] = SimpleDateFormat("HH:mm:ss", Locale.ROOT).format(Date(now))
            // Speed and similar values change all the time and would push everything else out
            val log = value != kind.last && now - kind.lastLoggedMs >= MIN_LOG_GAP_MS
            kind.last = value
            if (log) kind.lastLoggedMs = now
            log
        }
        if (isNew && logsMessages()) log("$name | $value")
    }

    private fun findCallbacks(type: Class<*>): Map<Int, Method> {
        val methods = type.declaredMethods
        val codes = try {
            val stub = Class.forName("${type.name}\$Stub", false, type.classLoader)
            methods.mapNotNull { method ->
                try {
                    stub.getDeclaredField("TRANSACTION_${method.name}").apply { isAccessible = true }.getInt(null) to method
                } catch (_: Exception) {
                    null
                }
            }.toMap()
        } catch (_: Exception) {
            emptyMap()
        }
        return codes.ifEmpty { if (methods.size == 1) mapOf(IBinder.FIRST_CALL_TRANSACTION to methods[0]) else emptyMap() }
    }

    private fun method(target: Any, name: String): Method? = target.javaClass.methods.firstOrNull { it.name == name }

    private fun arguments(method: Method, listener: Any): Array<Any> = method.parameterTypes.map { type ->
        when {
            type.isInstance(listener) -> listener
            type == String::class.java -> packageName
            else -> throw IllegalArgumentException("${method.name} needs ${type.simpleName}")
        }
    }.toTypedArray()

    private fun reason(error: Exception): String {
        val cause = (error as? InvocationTargetException)?.targetException ?: error
        return "${cause.javaClass.simpleName}: ${cause.message}"
    }

    private fun hex(byte: Byte) = "%02X".format(byte)

    private companion object {
        const val FIRST_CALL_TRANSACTION = IBinder.FIRST_CALL_TRANSACTION
        const val LAST_CALL_TRANSACTION = IBinder.LAST_CALL_TRANSACTION
        const val MAX_KINDS = 200
        const val MAX_VALUES = 16
        const val MAX_BYTES = 64
        const val MIN_LOG_GAP_MS = 700L
    }
}
