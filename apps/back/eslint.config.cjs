// const nx = require('@nx/eslint-plugin');
// const baseConfig = require('../../eslint.config.cjs');
//
// module.exports = [
//   ...baseConfig,
//   {ignores: ['**/dist', '**/node_modules', "**/src/**/*"]},
//   {
//
//     files: ['**/*.ts'],
//     rules: {},
//   },
// ];
//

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
		plugins: {
			nestjs: nestjsPlugin,
		},
		rules: {
			'nestjs/use-validation-pipe': 'error',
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
