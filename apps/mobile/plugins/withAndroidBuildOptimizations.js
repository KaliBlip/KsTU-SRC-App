const { withGradleProperties } = require('expo/config-plugins');

/**
 * Prevents Linux OOM killer (`clang++ Killed`) on EAS Android workers when compiling
 * heavy C++20/JSI modules (`@shopify/react-native-skia`, `react-native-reanimated`,
 * `react-native-nitro-modules`, `react-native-mmkv`, `react-native-worklets`):
 *
 * 1. Limits `reactNativeArchitectures` to `arm64-v8a` (64-bit ARM devices), skipping
 *    `armeabi-v7a`, `x86`, and `x86_64` which cuts C++ compilation load by 75% and
 *    dramatically reduces APK size.
 * 2. Disables cross-project parallel CMake execution (`org.gradle.parallel=false`) and
 *    caps `org.gradle.workers.max=2` so Ninja/clang++ and the Kotlin compiler daemon
 *    do not exhaust container RAM simultaneously.
 * 3. Sets a balanced JVM heap (`-Xmx3072m`) so the Gradle daemon leaves sufficient
 *    native memory headroom for C++ template compilation.
 */
module.exports = function withAndroidBuildOptimizations(config) {
  return withGradleProperties(config, (modConfig) => {
    const overrides = {
      reactNativeArchitectures: 'arm64-v8a',
      'org.gradle.parallel': 'false',
      'org.gradle.workers.max': '2',
      'org.gradle.jvmargs':
        '-Xmx2560m -XX:MaxMetaspaceSize=512m -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8',
      'kotlin.daemon.jvmargs': '-Xmx1536m',
    };

    for (const [key, value] of Object.entries(overrides)) {
      const existingIndex = modConfig.modResults.findIndex(
        (item) => item.type === 'property' && item.key === key,
      );
      const entry = { type: 'property', key, value };
      if (existingIndex >= 0) {
        modConfig.modResults[existingIndex] = entry;
      } else {
        modConfig.modResults.push(entry);
      }
    }

    return modConfig;
  });
};
