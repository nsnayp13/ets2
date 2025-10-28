import { test as base } from '@playwright/test';

type AuthFixtures = {
	login: (email: string, password: string) => Promise<void>;
	logout: () => Promise<void>;
	isAuthenticated: () => Promise<boolean>;
};

/**
 * Фикстуры для работы с аутентификацией
 * Используйте в тестах через: `test.extend(authFixtures)`
 */
export const authFixtures = base.extend<AuthFixtures>({
	login: async ({ page }, use) => {
		await use(async (email: string, password: string) => {
			// Переход на страницу авторизации
			await page.goto('/auth/sign-in');

			// Заполнение формы
			const emailInput = page.locator('input[type="email"], input[name="login"]');
			const passwordInput = page.locator('input[type="password"]');
			const submitButton = page.locator('button[type="submit"]');

			await emailInput.fill(email);
			await passwordInput.fill(password);
			await submitButton.click();

			// Ожидание редиректа после успешной авторизации
			await page.waitForURL('/', { timeout: 10000 });
		});
	},

	logout: async ({ page }, use) => {
		await use(async () => {
			// Найти кнопку выхода и кликнуть
			const logoutButton = page.locator('button:has-text("Выйти"), a:has-text("Выйти")');

			if (await logoutButton.isVisible({ timeout: 2000 })) {
				await logoutButton.click();
				await page.waitForURL(/\/auth\/sign-in/, { timeout: 5000 });
			}
		});
	},

	isAuthenticated: async ({ page }, use) => {
		await use(async () => {
			// Проверка наличия токена в localStorage
			const token = await page.evaluate(() => localStorage.getItem('access_token'));
			return !!token;
		});
	},
});
