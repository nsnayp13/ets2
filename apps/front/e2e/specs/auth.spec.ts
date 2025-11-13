import { test, expect } from '@playwright/test';
import { authFixtures } from '../fixtures/auth.fixtures';
import { SignInPage } from '../fixtures/page-objects';

// Используем кастомные фикстуры с методами авторизации
// const authenticatedTest = test.extend(authFixtures);
const baseURL = process.env['BASE_URL'];

test.describe('Authentication', () => {
	test('should navigate to sign-in page', async ({ page }) => {

    console.log('Testing with baseURL:', baseURL);


		const signInPage = new SignInPage(page);
		await signInPage.goto();

		await expect(signInPage.emailInput).toBeVisible();
		await expect(signInPage.passwordInput).toBeVisible();
		await expect(signInPage.submitButton).toBeVisible();
	});

	test('should show error on invalid credentials', async ({ page }) => {
		const signInPage = new SignInPage(page);
		await signInPage.goto();

		await signInPage.login('invalid@example.com', 'wrongpassword');

		// Проверка что остались на странице логина (не было редиректа)
		await expect(page.url()).toContain('/auth/sign-in');

		// Если есть сообщение об ошибке, проверяем его
		if ((await signInPage.errorMessage.count()) > 0) {
			await expect(signInPage.errorMessage.first()).toBeVisible();
		}
	});

	test('should handle empty form submission', async ({ page }) => {
		const signInPage = new SignInPage(page);
		await signInPage.goto();

		// Попытка отправить пустую форму
		await signInPage.submit();

		// Должна быть валидация
		await expect(page.url()).toContain('/auth/sign-in');
	});

	// Пример интеграционного теста с реальной авторизацией
	// Раскомментируйте и заполните правильными credentials для использования
	/*
	authenticatedTest('should successfully login and redirect', async ({ page, login }) => {
		const testEmail = 'test@example.com';
		const testPassword = 'testpassword';

		await login(testEmail, testPassword);

		// Проверка что произошел редирект на главную
		expect(page.url()).toBe('http://localhost:5000/');

		// Проверка что токен сохранен
		const token = await page.evaluate(() => localStorage.getItem('access_token'));
		expect(token).toBeTruthy();
	});
	*/
});
