# Meal Planning

Веб-приложение для семейного планирования питания: Vue 3 SPA и Nest API с Postgres.

## Что нужно

- Node.js 22+
- Docker и Docker Compose (локальный Postgres)
- npm

## Быстрый старт

Из корня репозитория:

```bash
npm ci
npm ci --prefix api
cp .env.example .env
npm run db:up
```

В `.env` уже есть значения для compose-базы (`meal` / `meal` / `meal_planning`). Меняйте их только вместе с `docker-compose.yml`.

В двух терминалах:

```bash
npm run api:dev
```

```bash
npm run dev
```

- API: `http://localhost:3000` (или `PORT` из `.env`)
- Веб: адрес, который покажет Vite (обычно `http://localhost:5173`)

При первом старте API применяет схему и при пустой БД заливает демо-рецепты.

Остановить Postgres:

```bash
npm run db:down
```

## Переменные окружения

Файл `.env` в корне (или `api/.env`). API читает первый найденный из кандидатов `.env` / `../.env` и не перезаписывает уже заданные в окружении переменные.

| Переменная                  | Назначение                                                               |
| --------------------------- | ------------------------------------------------------------------------ |
| `DATABASE_URL`              | Строка подключения к Postgres                                            |
| `PORT`                      | Порт HTTP API (по умолчанию `3000`)                                      |
| `GIGACHAT_CREDENTIALS`      | Basic-credentials GigaChat (как в `projects/agents`); без них — fallback |
| `GIGACHAT_SCOPE`            | Scope OAuth, по умолчанию `GIGACHAT_API_PERS`                            |
| `GIGACHAT_MODEL`            | Модель, по умолчанию `GigaChat-2`                                        |
| `GIGACHAT_VERIFY_SSL_CERTS` | `true`/`false`, проверка SSL (как в agents; по умолчанию `false`)        |

`.env` в git не попадает; ориентир — `.env.example`.

## Сборка

```bash
npm run build
npm run api:build
```

Прод-запуск API после сборки (нужны живой Postgres и `.env`):

```bash
npm run api:start
```

## Ручная приёмка

Чеклисты для `master`, ветки фичи и открытых МР: [docs/manual-test-cases.md](docs/manual-test-cases.md).

## Полезные команды

| Команда             | Что делает                  |
| ------------------- | --------------------------- |
| `npm run lint`      | ESLint                      |
| `npm run format`    | Prettier                    |
| `npm test`          | Юнит-тесты фронтовой логики |
| `npm run db:up`     | Поднять Postgres            |
| `npm run db:down`   | Остановить Postgres         |
| `npm run api:dev`   | Nest в watch-режиме         |
| `npm run api:build` | Сборка API                  |
| `npm run api:start` | Запуск собранного API       |
