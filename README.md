# Claudix

Площадка с играми: Лимонный Икс и Лига Улиц. Общие аккаунты и облачные сохранения.

- `public/` — сайт (хаб и игры), раздаётся как статика
- `app/` — приложение для iOS (Expo): `node update-games.js` вшивает игры из `public/`, сборка — Actions → «Сборка iOS»
- `src/worker.js` — Cloudflare Worker: регистрация, вход, сохранения (база D1)
- `wrangler.toml` — настройки деплоя, сюда вписан Database ID базы `claudix-db`
