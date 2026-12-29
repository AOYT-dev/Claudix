// Быстрые обновления (EAS Update): приложение само скачивает новые игры без новой сборки.
// Основные настройки лежат в app.json, сюда вынесено только это, чтобы git pull не спорил с тем, что Expo дописывает в app.json на Маке.
const PROJECT = "07c0b3fa-efc8-456c-8d87-58cf2b648023"; // номер проекта на expo.dev, не секрет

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
