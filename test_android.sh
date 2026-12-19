#!/usr/bin/env bash
# Proyecto Android mínimo, sin dependencias de interfaz ni datos reales
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/demo/src/main"
cd "$tmp/demo"
echo 'rootProject.name = "Demo"' > settings.gradle
gradle --no-daemon wrapper --gradle-version 8.11.1
cat > settings.gradle <<'END'
pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "Demo"
END
cat > build.gradle <<'END'
plugins { id 'com.android.application' version '8.9.2' }
android {
    namespace 'org.example.democheck'
    compileSdk 35
    defaultConfig {
        minSdk 24
        targetSdk 35
        versionCode 1
        versionName '1'
    }
}
END
echo '<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application android:label="GitFree"/></manifest>' > src/main/AndroidManifest.xml
cd - >/dev/null
python3 build.py "$tmp/demo" --type android --trusted --output "$tmp/artifacts"
cd "$tmp/artifacts"
sha256sum -c *.sha256
unzip -p demo-*.zip '*.apk' > check.apk
unzip -t check.apk
