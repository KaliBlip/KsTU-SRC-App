const { withGradleProperties } = require('expo/config-plugins');

/**
 * Prevents Linux OOM killer (`clang++ Killed`) on EAS Android workers when compiling
 * heavy C++20/JSI modules (`@shopify/react-native-skia`, `react-native-reanimated`,
 * `react-native-nitro-modules`, `react-native-mmkv`, `react-native-worklets`):
 *
 * 1. Limits `reactNativeArchitectures` to `arm64-v8a` (64-bit ARM devices), skipping
 *    `armeabi-v7a`, `x86`, and `x86_64` which cuts C++ compilation load by 75% and
 *    dramatically reduces APK size.
 * 2. Caps `org.gradle.workers.max=1` (in addition to `org.gradle.parallel=false`) so
 *    even when CI/EAS `GRADLE_OPTS` sets `-Dorg.gradle.parallel=true`, heavy R8
 *    minification and C++ CMake builds (`skia`, `reanimated`) never run concurrently.
 * 3. Allocates `-Xmx3584m` / `MaxMetaspaceSize=1g` for release R8/bundle tasks while
 *    capping the Kotlin daemon at `-Xmx1024m`.
 */
module.exports = function withAndroidBuildOptimizations(config) {
  return withGradleProperties(config, (modConfig) => {
    const overrides = {
      reactNativeArchitectures: 'arm64-v8a',
      'org.gradle.parallel': 'false',
      'org.gradle.workers.max': '1',
      'org.gradle.jvmargs':
        '-Xmx3584m -XX:MaxMetaspaceSize=1g -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8',
      'kotlin.daemon.jvmargs': '-Xmx1024m',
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
