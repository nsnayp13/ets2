const nx = require('@nx/eslint-plugin');
const { join } = require('path');
const baseConfig = require('../../eslint.base.config.cjs');
const angularESLint = require('@angular-eslint/eslint-plugin');
const rxjsPlugin = require('eslint-plugin-rxjs-angular');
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
			'rxjs-angular': rxjsPlugin,
		},
		rules: {
			'@angular-eslint/directive-selector': [
				'error',
				{
					type: 'attribute',
					prefix: 'app',
					style: 'camelCase',
				},
			],
			'@angular-eslint/component-selector': [
				'error',
				{
					type: 'element',
					prefix: 'app',
					style: 'kebab-case',
				},
			],
			'rxjs-angular/prefer-async-pipe': 'error',
			'rxjs-angular/prefer-takeuntil': 'error',
		},
	},
	{
		ignores: ['**/*.spec.ts', '**/assets/**/*', 'jest.config.ts'],
	},
	{
		files: ['**/*.html'],
		rules: {
			'@angular-eslint/template/accessibility-alt-text': 'error',
			'@angular-eslint/template/accessibility-elements-content': 'error',
			'@angular-eslint/template/accessibility-label-has-associated-control': 'error',
		},
	},
];
