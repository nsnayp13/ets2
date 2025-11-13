import { test, expect } from '@playwright/test';
import { HomePage, NavigationHelper } from '../fixtures/page-objects';

test.describe('Navigation', () => {
	test('should have working header navigation', async ({ page }) => {
		const homePage = new HomePage(page);
		await homePage.goto();

		await expect(homePage.header).toBeVisible();
	});

	test('should have working footer', async ({ page }) => {
		const homePage = new HomePage(page);
		await homePage.goto();

		await expect(homePage.footer).toBeVisible();
	});

	test('should navigate to different pages', async ({ page }) => {
		const navigationHelper = new NavigationHelper(page);

		await page.goto('http://localhost:5000/');

		// Пример проверки перехода на другую страницу
		// Раскомментируйте и адаптируйте под ваш маршрутинг
		/*
		await navigationHelper.clickMenuItem('Контакты');
		await navigationHelper.waitForNavigation();

		expect(await navigationHelper.getCurrentUrl()).toContain('/contacts');
		*/
	});

	test('should handle mobile menu', async ({ page, isMobile }) => {
		test.skip(!isMobile, 'This test only runs on mobile');

		const homePage = new HomePage(page);
		await homePage.goto();

		// Логика для мобильного меню
		const menuToggle = page.locator('button[aria-label="Menu"], .menu-toggle');

		if (await menuToggle.isVisible({ timeout: 2000 })) {
			await menuToggle.click();
			await expect(page.locator('nav')).toBeVisible();
		}
	});
});
