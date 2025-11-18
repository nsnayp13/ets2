# E2E Тестирование

End-to-End тестирование выполняется с помощью [Playwright](https://playwright.dev/).

## Инструменты

- **Playwright** - фреймворк для E2E тестирования
- **@nx/playwright** - интеграция Playwright с Nx
- **TypeScript** - язык для написания тестов

## Установка

Пакеты уже установлены:

```bash
# В корне проекта
yarn add -D playwright @playwright/test

# В apps/front
yarn add -D @nx/playwright
```

Браузеры Playwright устанавливаются отдельно:

```bash
# Установка браузера Chromium
yarn playwright:install
# или
yarn playwright install chromium
```

**Важно**: После установки пакетов Playwright, обязательно установите браузеры командой выше. Без установленных браузеров E2E тесты не будут работать.

## Структура E2E тестов

```
apps/front/
├── playwright.config.ts         # Конфигурация Playwright
└── e2e/
    ├── fixtures/                # Переиспользуемые фикстуры
    │   ├── auth.fixtures.ts     # Авторизация
    │   └── page-objects.ts      # Page Object Model
    ├── specs/                   # Файлы с тестами
    │   ├── example.spec.ts      # Примеры
    │   ├── auth.spec.ts         # Тесты авторизации
    │   └── navigation.spec.ts   # Тесты навигации
    ├── tsconfig.json
    └── README.md
```

## Команды

### Базовые команды

```bash
# Запуск всех E2E тестов
yarn test:e2e
npx playwright test front/e2e

# Запуск через nx
nx e2e front

# UI режим (рекомендуется для разработки)
yarn test:e2e:ui

# Конкретный браузер
yarn test:e2e:chromium
yarn test:e2e:firefox
yarn test:e2e:webkit
```

### Продвинутые команды

```bash
# Конкретный файл с тестами
nx e2e front --spec=auth.spec.ts

# Конкретный тест
nx e2e front --grep="should login"

# Отладка (headed mode)
nx e2e front --debug

# Все браузеры
nx e2e front

# Только рабочий браузер
nx e2e front --configuration=chromium
```

## Конфигурация

Файл `apps/front/playwright.config.ts` содержит все настройки:

```typescript
use: {
  baseURL: 'http://localhost:5000',
  trace: 'on-first-retry',      // Трасинг при ретрае
  screenshot: 'only-on-failure', // Скриншоты только при ошибках
  video: 'retain-on-failure',    // Видео только при ошибках
}

webServer: {
  command: 'nx serve front',
  url: 'http://localhost:5000',
  reuseExistingServer: !process.env.CI,
}
```

### Проекты (браузеры)

- `chromium` - Chrome/Edge (Desktop)
- `firefox` - Firefox (Desktop)
- `webkit` - Safari (Desktop)
- `mobile-chrome` - Chrome (Mobile)
- `mobile-safari` - Safari (Mobile)

## Написание тестов

### Базовый пример

```typescript
import { test, expect } from '@playwright/test';

test('should load home page', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('h1')).toHaveText('Welcome');
});
```

### Использование Page Objects

```typescript
import { SignInPage } from '../fixtures/page-objects';

test('should login', async ({ page }) => {
	const signInPage = new SignInPage(page);
	await signInPage.goto();
	await signInPage.login('user@example.com', 'password');
	await expect(page).toHaveURL('/');
});
```

### Использование Fixtures

```typescript
import { authFixtures } from '../fixtures/auth.fixtures';

const test = base.extend(authFixtures);

test('should be authenticated', async ({ page, login }) => {
	await login('user@public.com', 'password');
	const token = await page.evaluate(() => localStorage.getItem('access_token'));
	expect(token).toBeTruthy();
});
```

### Группировка тестов

```typescript
test.describe('Authentication', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/auth/sign-in');
	});

	test('should show error for invalid credentials', async ({ page }) => {
		// ...
	});

	test('should show error for empty form', async ({ page }) => {
		// ...
	});
});
```

## Page Object Model

Page Objects инкапсулируют взаимодействие с UI элементами:

```typescript
export class SignInPage {
	readonly page: Page;
	readonly emailInput: Locator;
	readonly passwordInput: Locator;
	readonly submitButton: Locator;

	constructor(page: Page) {
		this.page = page;
		this.emailInput = page.locator('input[type="email"]');
		this.passwordInput = page.locator('input[type="password"]');
		this.submitButton = page.locator('button[type="submit"]');
	}

	async goto() {
		await this.page.goto('/auth/sign-in');
	}

	async login(email: string, password: string) {
		await this.emailInput.fill(email);
		await this.passwordInput.fill(password);
		await this.submitButton.click();
	}
}
```

## Custom Fixtures

Фикстуры для переиспользования логики:

```typescript
export const authFixtures = base.extend({
	login: async ({ page }, use) => {
		await use(async (email: string, password: string) => {
			await page.goto('/auth/sign-in');
			// ... логика авторизации
		});
	},

	logout: async ({ page }, use) => {
		await use(async () => {
			// ... логика выхода
		});
	},
});
```

## Best Practices

### 1. Используйте data-testid

В компонентах:

```html
<button data-testid="submit-button">Submit</button>
```

В тестах:

```typescript
await page.locator('data-testid=submit-button').click();
```

### 2. Автоматические ожидания

Не используйте жесткие таймауты:

```typescript
// ❌ Плохо
await page.waitForTimeout(2000);

// ✅ Хорошо
await expect(locator).toBeVisible();
await page.waitForLoadState('networkidle');
```

### 3. Изолируйте тесты

Каждый тест должен быть независимым:

```typescript
test('should login', async ({ page }) => {
	// Тест создает свое состояние
	await page.goto('/auth/sign-in');
	// ...
});
```

### 4. Группируйте тесты

Используйте `test.describe` для логической группировки:

```typescript
test.describe('User Profile', () => {
	test('should display user info', async ({ page }) => {});
	test('should edit profile', async ({ page }) => {});
});
```

### 5. Используйте Page Objects

Инкапсулируйте взаимодействие с UI:

```typescript
// ❌ Плохо
await page.locator('input[type="email"]').fill('user@example.com');
await page.locator('input[type="password"]').fill('password');
await page.locator('button[type="submit"]').click();

// ✅ Хорошо
await signInPage.login('user@example.com', 'password');
```

## Отладка

### UI режим

Лучший способ для отладки:

```bash
yarn test:e2e:ui
```

### Debug режим

Запуск в headed режиме:

```bash
nx e2e front --debug
```

### Playwright Inspector

Автоматический UI inspector:

```bash
PWDEBUG=1 yarn test:e2e
```

### Step through

Добавьте `await page.pause()` в код теста:

```typescript
test('should login', async ({ page }) => {
	await page.goto('/');
	await page.pause(); // Остановка для инспекции
});
```

## Отчеты

HTML отчет генерируется после каждого запуска:

```bash
npx playwright show-report
```

### Trace Viewer

Для просмотра трассировки падений:

```bash
npx playwright show-trace test-results/trace.zip
```

## CI/CD

В CI/CD окружении:

```yaml
# .github/workflows/e2e.yml
- name: Run E2E tests
  run: |
      yarn test:e2e --configuration=chromium
```

Или через nx:

```bash
nx e2e front --configuration=chromium
```

## Troubleshooting

### Порт занят

Измените порт или остановите процесс:

```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:5000 | xargs kill
```

Или измените `BASE_URL`:

```bash
BASE_URL=http://localhost:8080 yarn test:e2e
```

### Нестабильные тесты

1. Проверьте race conditions
2. Добавьте правильные ожидания
3. Увеличьте таймауты в конфиге
4. Используйте `waitFor` вместо `waitForTimeout`

### Баги в Playwright

Обновите Playwright:

```bash
yarn playwright install
```

## Дополнительные ресурсы

- [Playwright Documentation](https://playwright.dev/)
- [Nx Playwright Plugin](https://nx.dev/nx-api/playwright)
- [Best Practices](https://playwright.dev/docs/best-practices)
- [Page Object Model](https://playwright.dev/docs/pom)
