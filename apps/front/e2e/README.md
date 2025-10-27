# E2E Testing with Playwright

Данная директория содержит end-to-end тесты для frontend приложения ETS.

## Установка

**Важно**: После установки пакетов Playwright, обязательно установите браузеры:

```bash
yarn playwright:install
# или
yarn playwright install chromium
```

## Структура

```
e2e/
├── fixtures/              # Фикстуры и утилиты
│   ├── auth.fixtures.ts   # Фикстуры для работы с авторизацией
│   └── page-objects.ts    # Page Object Model для страниц
├── specs/                 # Файлы с тестами
│   ├── example.spec.ts    # Примеры базовых тестов
│   ├── auth.spec.ts       # Тесты авторизации
│   └── navigation.spec.ts # Тесты навигации
├── tsconfig.json          # TypeScript конфигурация
└── .gitignore            # Игнорируемые файлы
```

## Команды

### Установка браузеров (требуется один раз)

```bash
yarn playwright:install
```

### Запуск всех тестов

```bash
yarn test:e2e
# или
nx e2e front
```

### Запуск в UI режиме (рекомендуется для разработки)

```bash
yarn test:e2e:ui
# или
nx e2e front --configuration=ui
```

### Запуск в конкретном браузере

```bash
yarn test:e2e:chromium
yarn test:e2e:firefox
yarn test:e2e:webkit
```

### Запуск конкретного теста

```bash
nx e2e front --spec=auth.spec.ts
```

### Запуск с отладкой

```bash
nx e2e front --debug
```

## Конфигурация

Конфигурация находится в `apps/front/playwright.config.ts`.

### Основные настройки:

- **Base URL**: `http://localhost:5000`
- **Browsers**: Chromium, Firefox, WebKit
- **Mobile**: Pixel 5, iPhone 12
- **Screenshots**: Только при падении
- **Videos**: Только при падении
- **Traces**: При ретрае

### Web Server

Playwright автоматически запускает приложение через `nx serve front` перед запуском тестов.

## Page Objects

Используйте Page Object Model для инкапсуляции логики работы со страницами:

```typescript
import { SignInPage } from '../fixtures/page-objects';

test('should login', async ({ page }) => {
	const signInPage = new SignInPage(page);
	await signInPage.goto();
	await signInPage.login('user@example.com', 'password');
});
```

## Fixtures

Используйте custom fixtures для переиспользуемой логики:

```typescript
import { authFixtures } from '../fixtures/auth.fixtures';

const test = base.extend(authFixtures);

test('should be authenticated', async ({ page, login }) => {
	await login('user@example.com', 'password');
	// Дальнейшие проверки
});
```

## Best Practices

1. **Используйте Page Objects** - инкапсулируйте взаимодействие с UI
2. **Используйте data-testid** - для стабильных селекторов
3. **Избегайте жестких таймаутов** - используйте автоматические ожидания
4. **Очищайте состояние** - каждый тест должен быть независимым
5. **Используйте fixtures** - для переиспользуемой логики
6. **Группируйте тесты** - используйте `test.describe`

## Отчеты

После запуска тестов результаты сохраняются в:

- `test-results/` - артефакты разработки
- `playwright-report/` - HTML отчет

Для просмотра отчета:

```bash
npx playwright show-report
```

## CI/CD

В CI/CD тесты запускаются в headless режиме:

```bash
nx e2e front --configuration=chromium
```

## Troubleshooting

### Проблемы с портом

Если порт 5000 занят, измените порт в `playwright.config.ts` или используйте переменную окружения:

```bash
BASE_URL=http://localhost:8080 yarn test:e2e
```

### Нестабильные тесты

- Увеличьте таймауты в `playwright.config.ts`
- Добавьте `--headed` флаг для отладки
- Проверьте race conditions и правильно используйте `waitFor`

### Баги в Playwright

Если встречаете проблемы, обновите Playwright:

```bash
yarn playwright install
```
