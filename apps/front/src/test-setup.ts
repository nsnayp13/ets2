// @ts-expect-error https://thymikee.github.io/jest-preset-angular/docs/getting-started/test-environment
globalThis.ngJest = {
	testEnvironmentOptions: {
		errorOnUnknownElements: true,
		errorOnUnknownProperties: true,
	},
};

import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';

// Mocks для браузерных API

global.ResizeObserver = class ResizeObserver {
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	observe() {}
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	unobserve() {}
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	disconnect() {}
};

global.IntersectionObserver = class IntersectionObserver {
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	constructor() {}
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	observe() {}
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	unobserve() {}
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	disconnect() {}
} as unknown as typeof IntersectionObserver;

// Подавление console.error для ResizeObserver

const originalError = console.error;

console.error = (...args: unknown[]) => {
	if (typeof args[0] === 'string' && args[0].includes('ResizeObserver')) {
		return; // Игнорируем ошибки ResizeObserver
	}
	originalError(...args);
};

setupZoneTestEnv();
