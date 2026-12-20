const { withAndroidManifest } = require('expo/config-plugins');

const OPTIONAL_HARDWARE_FEATURES = [
  'android.hardware.camera',
  'android.hardware.camera.autofocus',
  'android.hardware.location',
  'android.hardware.location.gps',
  'android.hardware.location.network',
  'android.hardware.microphone',
];

module.exports = function withAndroidDeviceCompatibility(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    const mainActivity = manifest.application?.[0]?.activity?.find(
      (activity) => activity.$?.['android:name'] === '.MainActivity',
    );

    // This app is portrait-first, but its screens can still be used in
    // landscape. Avoid requiring portrait-capable hardware in Play targeting.
    if (mainActivity?.$) {
      delete mainActivity.$['android:screenOrientation'];
    }

    const usesFeatures = manifest['uses-feature'] ?? [];
    for (const featureName of OPTIONAL_HARDWARE_FEATURES) {
      const existingFeature = usesFeatures.find(
        (feature) => feature.$?.['android:name'] === featureName,
      );

      if (existingFeature) {
        existingFeature.$['android:required'] = 'false';
      } else {
        usesFeatures.push({
          $: {
            'android:name': featureName,
            'android:required': 'false',
          },
        });
      }
    }

    manifest['uses-feature'] = usesFeatures;
    return modConfig;
  });
};
