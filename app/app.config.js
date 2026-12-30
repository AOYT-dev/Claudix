// Основные настройки лежат в app.json. Здесь то, что Expo не должен перезаписывать на Маке: быстрые обновления и Android.
const { withMainActivity } = require("expo/config-plugins");
const PROJECT = "07c0b3fa-efc8-456c-8d87-58cf2b648023"; // номер проекта на expo.dev, не секрет

// Android: игра на весь экран. Системные кнопки прячем, они выезжают, если провести от края.
// Сделано без отдельной библиотеки, чтобы быстрые обновления подходили и айфону, и Андроиду.
const FULL = `
  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      val bars = androidx.core.view.WindowCompat.getInsetsController(window, window.decorView)
      bars.systemBarsBehavior = androidx.core.view.WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      bars.hide(androidx.core.view.WindowInsetsCompat.Type.systemBars())
    }
  }
`;
const fullScreen = (config) => withMainActivity(config, (c) => {
  let s = c.modResults.contents;
  if (s.includes("onWindowFocusChanged")) return c;
  const at = s.lastIndexOf("}");
  if (c.modResults.language !== "kt" || at < 0) throw new Error("MainActivity изменился: полный экран не вставить");
  c.modResults.contents = s.slice(0, at) + FULL + s.slice(at);
  return c;
});

module.exports = ({ config }) => {
  const eas = { projectId: PROJECT, ...(config.extra && config.extra.eas) };
  return fullScreen({
    ...config,
    extra: { ...config.extra, eas },
    updates: { url: "https://u.expo.dev/" + eas.projectId, checkAutomatically: "ON_LOAD", fallbackToCacheTimeout: 0 },
    // обновление получат только приложения с тем же номером версии
    runtimeVersion: { policy: "appVersion" },
    android: {
      package: "com.aoyt.claudix",
      ...config.android,
      adaptiveIcon: { foregroundImage: "./icon-android.png", backgroundImage: "./icon-android-bg.png", backgroundColor: "#eef7fe" },
      permissions: ["android.permission.RECORD_AUDIO", "android.permission.MODIFY_AUDIO_SETTINGS"], // рация в Лиге
      blockedPermissions: ["android.permission.READ_EXTERNAL_STORAGE", "android.permission.WRITE_EXTERNAL_STORAGE", "android.permission.SYSTEM_ALERT_WINDOW"],
    },
  });
};
