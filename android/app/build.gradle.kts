import java.util.Properties
import javax.inject.Inject

plugins { id("com.android.application") }

// Upload key details live in android/keystore.properties, which is never committed. See PLAYSTORE.md.
val keystore = Properties().apply {
    rootProject.file("keystore.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}

android {
    namespace = "com.hellhorde.game"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.hellhorde.game"
        minSdk = 26
        targetSdk = 36
        versionCode = 1 // raise by 1 for every upload to Play
        versionName = "1.0"
    }

    if (!keystore.isEmpty) {
        signingConfigs.create("upload") {
            storeFile = rootProject.file(keystore.getProperty("storeFile"))
            storePassword = keystore.getProperty("storePassword")
            keyAlias = keystore.getProperty("keyAlias")
            keyPassword = keystore.getProperty("keyPassword")
        }
        buildTypes.getByName("release").signingConfig = signingConfigs.getByName("upload")
    }
}

/** Bundles the web game from the folder above, so the app and the website share one copy of the code. */
abstract class BundleGame @Inject constructor(private val files: FileSystemOperations) : DefaultTask() {
    @get:Internal abstract val source: DirectoryProperty
    @get:InputFiles @get:PathSensitive(PathSensitivity.RELATIVE)
    val game get() = source.asFileTree.matching { include("index.html", "js/**", "assets/**") }
    @get:OutputDirectory abstract val output: DirectoryProperty

    @TaskAction
    fun bundle() {
        files.sync {
            from(game)
            into(output)
        }
    }
}

val bundleGame = tasks.register<BundleGame>("bundleGame") {
    source.set(rootProject.layout.projectDirectory.dir(".."))
}

androidComponents {
    onVariants { it.sources.assets?.addGeneratedSourceDirectory(bundleGame, BundleGame::output) }
}
