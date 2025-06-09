// eslint.config.cjs
const eslint = require('@eslint/js');
const typescriptESLint = require('@typescript-eslint/eslint-plugin');
const prettierConfig = require('eslint-config-prettier');
const prettierPlugin = require('eslint-plugin-prettier/recommended');
const baseConfig = require('../../eslint.base.config.cjs');
const nestjsPlugin = require('eslint-plugin-nestjs');

module.exports = [
	...baseConfig,
	eslint.configs.recommended,
	{
		files: ['**/*.ts'],
		languageOptions: {
			parser: typescriptESLint.parser,
			ecmaVersion: 'latest',
			sourceType: 'module',
			parserOptions: {
				project: 'tsconfig.json',
			},
		},
		plugins: {
			'@nestjs': nestjsPlugin,
		},
		rules: {
			'@typescript-eslint/no-explicit-any': 'off',
			'@nestjs/use-validation-pipe': 'error',
			'@nestjs/use-guards': 'error',
			'@nestjs/use-interceptors': 'error',
			'@nestjs/use-pipes': 'error',
			'@nestjs/use-filters': 'error',
			'@nestjs/use-decorators': 'error',
			'@nestjs/use-controllers': 'error',
			'@nestjs/use-providers': 'error',
			'@nestjs/use-modules': 'error',
			'prettier/prettier': 'error',
			...typescriptESLint.configs.recommended.rules,
		},
	},
	prettierConfig,
	prettierPlugin,
	{
		ignores: ['node_modules', 'dist', '**/*.spec.ts', 'test/**/*'],
	},
];
