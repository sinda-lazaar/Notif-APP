// T49: lets the app's screen open over the lock screen and turn the screen on,
// so an urgent alert can be answered from a locked phone.
const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins');

module.exports = function withShowOverLockScreen(config) {
  return withAndroidManifest(config, (cfg) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(cfg.modResults);
    activity.$['android:showWhenLocked'] = 'true';
    activity.$['android:turnScreenOn'] = 'true';
    return cfg;
  });
};
