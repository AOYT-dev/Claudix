#!/bin/bash
# Готовит приложение на Маке и открывает его в Xcode. Ключи Apple не нужны.
#   bash mac.sh claudix   — Claudix
#   bash mac.sh harbor    — Rusty Harbor
set -e
cd "$(dirname "$0")"
no() { echo; echo "❌ $1"; exit 1; }
case "$1" in claudix) DIR=app; NAME=Claudix;; harbor) DIR=harbor; NAME=RustyHarbor;; *) no "Напиши, что собирать: bash mac.sh claudix  или  bash mac.sh harbor";; esac
[ "$(uname)" = "Darwin" ] || no "Это работает только на Маке."
[ -d /Applications/Xcode.app ] || ls -d /Applications/Xcode*.app >/dev/null 2>&1 || no "Нет Xcode. Поставь его из App Store, открой один раз и согласись с условиями."
xcodebuild -version >/dev/null 2>&1 || no "Xcode ещё не настроен. Открой его один раз, потом выполни: sudo xcode-select -s /Applications/Xcode.app"
V=$(xcodebuild -version | head -1 | tr -dc '0-9.' | cut -d. -f1); [ "$V" -ge 26 ] || no "Нужен Xcode 26 или новее, а у тебя $V."
xcodebuild -showsdks 2>/dev/null | grep -q iphoneos || no "В Xcode нет iOS. Открой Xcode → Settings → Components и скачай iOS."
command -v node >/dev/null || no "Нет Node.js. Поставь версию LTS с сайта nodejs.org."
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || no "Node.js старый, нужен 22 или новее: nodejs.org"
command -v pod >/dev/null || no "Нет CocoaPods. Поставь Homebrew с сайта brew.sh, потом выполни: brew install cocoapods"
export LANG=en_US.UTF-8 CI=1
cd "$DIR"
echo "1/4 Ставлю библиотеки…"; npm ci --no-audit --no-fund
echo "2/4 Вшиваю игры…"; node update-games.js
echo "3/4 Создаю проект Xcode…"; npx expo prebuild -p ios --clean --no-install
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $(date -u +%Y%m%d%H%M)" "ios/$NAME/Info.plist"
echo "4/4 Ставлю части для iOS (это долго)…"; (cd ios && pod install)
open "ios/$NAME.xcworkspace"
echo; echo "✅ Готово, Xcode открылся."
