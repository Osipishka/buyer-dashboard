# Кабинет покупателя

Стартовый проект на Next.js App Router, React, TypeScript и Tailwind CSS. Настройки shadcn/ui находятся в `components.json`. Для запуска не нужны база данных и переменные окружения.

## Разработка

Проверено на Node.js 24 и pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Откройте [localhost:3000](http://localhost:3000). Главная страница находится в `src/app/page.tsx`, стили в `src/app/globals.css`.

## Проверки

Команда `pnpm check` запускает ESLint, проверку типов, сборку и тесты Playwright. Тесты поднимают собранное приложение на порту 3178 и проверяют его при ширине экрана 360 и 1440 пикселей.

На Windows тесты используют Chrome из стандартного каталога Program Files. Если его нет или вы работаете на другой ОС, один раз выполните `pnpm exec playwright install chromium --only-shell`.
