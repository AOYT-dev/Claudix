// Быстрые обновления (EAS Update): приложение само скачивает новые игры без новой сборки.
// Основные настройки лежат в app.json, сюда вынесено только это, чтобы git pull не спорил с тем, что Expo дописывает в app.json на Маке.
const PROJECT = "8fe0cfc2-5370-48a1-a4d1-69c70170a67b"; // номер проекта на expo.dev, не секрет

module.exports = ({ config }) => {
  const eas = { projectId: PROJECT, ...(config.extra && config.extra.eas) };
  return {
    ...config,
    extra: { ...config.extra, eas },
    updates: { url: "https://u.expo.dev/" + eas.projectId, checkAutomatically: "ON_LOAD", fallbackToCacheTimeout: 0 },
    // обновление получат только приложения с тем же номером версии
    runtimeVersion: { policy: "appVersion" },
  };
};
