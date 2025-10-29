import { test, expect } from '@playwright/test';
import { authFixtures } from '../fixtures/auth.fixtures';
import { SignInPage, HomePage } from '../fixtures/page-objects';

test.describe('Example Tests', () => {
	test('should load home page', async ({ page }) => {
		const homePage = new HomePage(page);
		await homePage.goto();

		expect(await homePage.isLoaded()).toBeTruthy();
	});

	test('should display navigation elements', async ({ page }) => {
		const homePage = new HomePage(page);
		await homePage.goto();

		await expect(homePage.header).toBeVisible();
		await expect(homePage.footer).toBeVisible();
	});
});
