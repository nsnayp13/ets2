
## Angular Testing Utilities
@angular/core/testing (TestBed, ComponentFixture)
Стандартные утилиты для тестирования компонентов и сервисов

## Jest — Unit и Component Testing
Фреймворк: Jest
Пресет: jest-preset-angular (v14.4.0)
Конфигурация: apps/front/jest.config.ts
Настройка: apps/front/src/test-setup.ts с поддержкой Zone.js
Файлы: *.spec.ts

## Jasmine Marbles — RxJS Testing
Библиотека: jasmine-marbles (~0.9.1)
Для тестирования асинхронных операций и Observable

## Jest — Unit и Component Testing
Фреймворк: Jest
Пресет: jest-preset-angular (v14.4.0)
Конфигурация: apps/front/jest.config.ts
Настройка: apps/front/src/test-setup.ts с поддержкой Zone.js
Файлы: *.spec.ts

lib/ui-lib/.storybook/

# E2E Testing
Директория apps/front/e2e

Конфигурация:
apps/front/playwright.config.ts — с поддержкой Chromium, Firefox, WebKit и мобильных устройств
Автозапуск dev-server на http://localhost:5000
Структура E2E:
apps/front/e2e/fixtures/ — фикстуры и Page Objects
apps/front/e2e/specs/ — примеры тестов (авторизация, навигация, базовые)
Команды:
yarn test:e2e — запуск всех тестов
yarn test:e2e:ui — UI режим
yarn test:e2e:chromium — только Chromium
yarn test:e2e:firefox — только Firefox
yarn test:e2e:webkit — только WebKit
Документация:

# Unit тесты
nx test front

# Storybook
nx storybook front

# Build Storybook
nx build-storybook front

# Storybook Test Runner
nx test-storybook front

# e2e test

# Запуск в UI режиме (рекомендуется)
yarn test:e2e:ui

# Запуск всех тестов
yarn test:e2e

# Запуск конкретного теста
nx e2e front --spec=auth.spec.ts
