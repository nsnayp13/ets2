const nx = require('@nx/eslint-plugin');
const { join } = require('path');
const baseConfig = require('../../eslint.base.config.cjs');
const angularESLint = require('@angular-eslint/eslint-plugin');
const typescriptESLint = require('@typescript-eslint/eslint-plugin');

module.exports = [
	...baseConfig,
	...nx.configs['flat/angular'],
	...nx.configs['flat/angular-template'],
	{
		files: ['apps/front/src/app/**/*.ts'],
		languageOptions: {
			parser: typescriptESLint.parser,
			ecmaVersion: 'latest',
			sourceType: 'module',
			parserOptions: {
				project: join(__dirname, './tsconfig.app.json'),
			},
		},
		plugins: {
			'@angular-eslint': angularESLint,
		},
		rules: {
			'@angular-eslint/directive-selector': [
				'error',
				{
					type: 'attribute',
					prefix: 'ets',
					style: 'camelCase',
				},
			],
			'@angular-eslint/component-selector': [
				'warn',
				{
					type: 'element',
					prefix: 'ets',
					style: 'kebab-case',
				},
			],
			'no-console': 'warn',
		},
	},
	{
		files: ['**/*.spec.ts'],
		languageOptions: {
			parser: typescriptESLint.parser,
			parserOptions: {
				project: join(__dirname, './tsconfig.spec.json'),
			},
			globals: {
				describe: 'readonly',
				it: 'readonly',
				beforeEach: 'readonly',
				expect: 'readonly',
				jest: 'readonly',
			},
		},
	},
	{
		files: ['**/logger.service.ts'],
		rules: {
			'no-console': 'off',
		},
	},
	{
		files: ['**/*.html'],
		rules: {
			'@angular-eslint/template/click-events-have-key-events': 'off',
			'@angular-eslint/template/interactive-supports-focus': 'off',
			'@angular-eslint/template/elements-content': 'off',
		},
	},
	{
		ignores: [
			'**/assets/**/*',
			'**/dev-extreme.ts',
			'**/index.html',
			'**/dxgrid/**/*',
			'**/dx-instances-clients-facade.service.ts',
			'**/dx-instances-user-ext-facade.service.ts',
			'**/user-ext-facade.ts',
			'**/e2e/**', // Игнорируем E2E тесты
		],
	},
	{
		files: ['**/*.html'],
		rules: {},
	},
];
