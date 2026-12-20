const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

/**
 * Prevents Linux OOM killer on EAS Android workers when compiling heavy C++20/JSI
 * modules (`@shopify/react-native-skia`, `react-native-reanimated`,
 * `react-native-nitro-modules`, `react-native-mmkv`, `react-native-worklets`)
 * alongside release R8 minification:
 *
 * 1. Builds the ARM architectures used by phones and tablets plus x86_64 for
 *    compatible Chromebooks and other Android devices. x86 is omitted.
 * 2. Caps `org.gradle.workers.max=1` (in addition to `org.gradle.parallel=false`) so
 *    even when CI/EAS `GRADLE_OPTS` sets `-Dorg.gradle.parallel=true`, Gradle executes
 *    only one task at a time across subprojects.
 * 3. Configures G1 periodic GC + compact heap/metaspace limits for Gradle and Kotlin
 *    daemons so JVM RSS stays small during C++ builds.
 * 4. Orders `minifyReleaseWithR8` after all native CMake/externalNativeBuild tasks so
 *    R8 never inflates the Gradle daemon JVM before `skia` C++ compilation runs.
 */
module.exports = function withAndroidBuildOptimizations(config) {
  config = withGradleProperties(config, (modConfig) => {
    const overrides = {
      reactNativeArchitectures: 'armeabi-v7a,arm64-v8a,x86_64',
      'org.gradle.parallel': 'false',
      'org.gradle.workers.max': '1',
      'org.gradle.jvmargs':
        '-Xmx2560m -XX:MaxMetaspaceSize=768m -XX:+UseG1GC -XX:MinHeapFreeRatio=10 -XX:MaxHeapFreeRatio=25 -XX:G1PeriodicGCInterval=5000 -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8',
      'kotlin.daemon.jvmargs': '-Xmx768m',
      'kotlin.incremental': 'false',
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

  return withAppBuildGradle(config, (modConfig) => {
    const marker = '// kstu-android-build-optimizations-r8-order';
    if (!modConfig.modResults.contents.includes(marker)) {
      modConfig.modResults.contents += `

${marker}
gradle.projectsEvaluated {
    def nativeBuildTasks = rootProject.allprojects.collectMany { proj ->
        proj.tasks.findAll { t ->
            t.name.startsWith("buildCMake") || t.name.startsWith("externalNativeBuild")
        }
    }
    tasks.matching { it.name == "minifyReleaseWithR8" }.configureEach { r8Task ->
        r8Task.mustRunAfter(nativeBuildTasks)
    }
}
`;
    }
    return modConfig;
  });
};
