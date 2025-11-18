import { Page, Locator } from '@playwright/test';

/**
 * Page Object для страницы авторизации
 */
export class SignInPage {
	readonly page: Page;
	readonly emailInput: Locator;
	readonly passwordInput: Locator;
	readonly submitButton: Locator;
	readonly errorMessage: Locator;

	constructor(page: Page) {
		this.page = page;
		this.emailInput = page.locator('input[type="email"], input[name="login"]');
		this.passwordInput = page.locator('input[type="password"]');
		this.submitButton = page.locator('button[type="submit"]');
		this.errorMessage = page.locator('.error, [role="alert"]');
	}

	async goto() {
		await this.page.goto('http://localhost:5000/auth/sign-in');
	}

	async fillLoginForm(email: string, password: string) {
		await this.emailInput.fill(email);
		await this.passwordInput.fill(password);
	}

	async submit() {
		await this.submitButton.click();
	}

	async login(email: string, password: string) {
		await this.fillLoginForm(email, password);
		await this.submit();
	}
}

/**
 * Page Object для главной страницы
 */
export class HomePage {
	readonly page: Page;
	readonly header: Locator;
	readonly footer: Locator;
	readonly menu: Locator;

	constructor(page: Page) {
		this.page = page;
		this.header = page.locator('header, ets-header');
		this.footer = page.locator('footer, ets-footer');
		this.menu = page.locator('nav, ets-menu');
	}

	// async goto() {
	// 	await this.page.goto('/');
	// }

  async goto() {
    await this.page.goto('http://localhost:5000/');
  }

	async isLoaded() {
		await this.header.waitFor({ timeout: 5000 });
		return this.header.isVisible();
	}
}

/**
 * Page Object для навигации
 */
export class NavigationHelper {
	readonly page: Page;

	constructor(page: Page) {
		this.page = page;
	}

	async clickMenuItem(menuText: string) {
		const menuItem = this.page.locator(`text="${menuText}"`);
		await menuItem.click();
	}

	async getCurrentUrl() {
		return this.page.url();
	}

	async waitForNavigation() {
		await this.page.waitForLoadState('networkidle');
	}
}
