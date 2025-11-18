export default {
	displayName: 'front',
	preset: '../../jest.preset.js',
	setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
	coverageDirectory: '../../coverage/apps/front',
	testMatch: ['<rootDir>/src/**/*.spec.ts', '<rootDir>/src/**/*.test.ts'],
	testPathIgnorePatterns: [
		'<rootDir>/e2e/',
		'<rootDir>/src/test-setup.ts',
		'<rootDir>/src/environments/',
		'/e2e/',
		'<rootDir>/src/app/components/customs/dxgrid/',
	],
	transform: {
		'^.+\\.(ts|mjs|js|html)$': [
			'jest-preset-angular',
			{
				tsconfig: '<rootDir>/tsconfig.spec.json',
				stringifyContentPathRegex: '\\.(html|svg)$',
			},
		],
	},
	transformIgnorePatterns: [
		'node_modules/(?!.*\\.mjs$|@angular|rxjs|tslib|apollo-angular|@apollo/client|graphql)',
	],
	snapshotSerializers: [
		'jest-preset-angular/build/serializers/no-ng-attributes',
		'jest-preset-angular/build/serializers/ng-snapshot',
		'jest-preset-angular/build/serializers/html-comment',
	],
	testEnvironment: 'jsdom',
};

// Глобальные настройки должны быть в отдельном файле или в setupFilesAfterEnv
