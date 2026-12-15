plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val ciVersionCode = System.getenv("APP_VERSION_CODE")?.toIntOrNull() ?: 1
val ciVersionName = System.getenv("APP_VERSION_NAME")?.takeIf { it.isNotBlank() } ?: "1.0.0"

val customKeystorePath = System.getenv("KEYSTORE_PATH")?.takeIf { it.isNotBlank() }
val customKeystorePassword = System.getenv("KEYSTORE_PASSWORD") ?: ""
val customKeyAlias = System.getenv("KEY_ALIAS") ?: ""
val customKeyPassword = System.getenv("KEY_PASSWORD") ?: ""
val hasCustomKeystore =
    customKeystorePath != null &&
        file(customKeystorePath).exists() &&
        customKeystorePassword.isNotBlank() &&
        customKeyAlias.isNotBlank() &&
        customKeyPassword.isNotBlank()

android {
    namespace = "com.sync3.launcher"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.sync3.launcher"
        minSdk = 24
        targetSdk = 35
        versionCode = ciVersionCode
        versionName = ciVersionName
    }

    signingConfigs {
        if (hasCustomKeystore) {
            create("persistent") {
                storeFile = file(customKeystorePath!!)
                storePassword = customKeystorePassword
                keyAlias = customKeyAlias
                keyPassword = customKeyPassword
            }
        }
    }

    buildTypes {
        debug {
            if (hasCustomKeystore) {
                signingConfig = signingConfigs.getByName("persistent")
            }
        }
        release {
            isMinifyEnabled = false
            if (hasCustomKeystore) {
                signingConfig = signingConfigs.getByName("persistent")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
