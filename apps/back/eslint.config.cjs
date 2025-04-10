// eslint.config.cjs
const eslint = require('@eslint/js');
const typescriptESLint = require('@typescript-eslint/eslint-plugin');
const nestjsPlugin = require('eslint-plugin-nestjs');
const prettierConfig = require('eslint-config-prettier');
const prettierPlugin = require('eslint-plugin-prettier/recommended');
const baseConfig = require('../../eslint.config.cjs');
// eslint.config.cjs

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
		rules: {
			'@typescript-eslint/no-explicit-any': 'off',
			'prettier/prettier': 'error',
			...typescriptESLint.configs.recommended.rules,
		},
	},
	prettierConfig,
	prettierPlugin,
	{
		ignores: ['node_modules', 'dist', '**/*.spec.ts'],
	},
];
