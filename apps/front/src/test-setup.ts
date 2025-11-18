// Настройка ngJest test environment options
(
	globalThis as unknown as {
		ngJest?: {
			testEnvironmentOptions?: {
				errorOnUnknownElements: boolean;
				errorOnUnknownProperties: boolean;
			};
		};
	}
).ngJest = {
	testEnvironmentOptions: {
		errorOnUnknownElements: false,
		errorOnUnknownProperties: false,
	},
};

// Новый корректный импорт зон Angular для Jest
import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone/index.mjs';

// Инициализация зон
setupZoneTestEnv();

// Полифиллы — без них ломаются многие UI-компоненты
Object.defineProperty(window, 'CSS', { value: null });

Object.defineProperty(document, 'doctype', {
	value: '<!DOCTYPE html>',
});

Object.defineProperty(window, 'getComputedStyle', {
	value: () => ({
		getPropertyValue: () => '',
		display: 'none',
	}),
});

// Полифилл crypto.randomUUID для тестов
if (!(globalThis as unknown as { crypto?: Crypto }).crypto) {
	(globalThis as unknown as { crypto?: Partial<Crypto> }).crypto = {};
}

if (!(globalThis.crypto as Partial<Crypto>).randomUUID) {
	(globalThis.crypto as Partial<Crypto>).randomUUID = () =>
		'00000000-0000-0000-0000-000000000000'; // UUID валидного формата
}
