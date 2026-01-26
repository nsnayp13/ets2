const nx = require('@nx/eslint-plugin');
const eslint = require('@eslint/js');
const typescriptESLint = require('@typescript-eslint/eslint-plugin');
const prettierConfig = require('eslint-config-prettier');
const prettierPlugin = require('eslint-plugin-prettier/recommended');
const unusedImports = require('eslint-plugin-unused-imports');

module.exports = [
	...nx.configs['flat/base'],
	...nx.configs['flat/typescript'],
	...nx.configs['flat/javascript'],
	eslint.configs.recommended,
	{
		ignores: ['**/dist', '**/node_modules'],
	},
	{
		files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
		plugins: {
			'unused-imports': unusedImports,
		},
		rules: {
			'@nx/enforce-module-boundaries': [
				'error',
				{
					enforceBuildableLibDependency: false,
					allow: [
						'lib/service/**',
						'lib/config/**',
						'lib/db-config/**',
						'^.*/eslint(\\.base)?\\.config\\.[cm]?js$',
					],
					depConstraints: [
						{
							sourceTag: '*',
							onlyDependOnLibsWithTags: ['*',"scope:shared"],
						},
					],
				},
			],
      'prettier/prettier': [
        'error',
        {
          endOfLine: 'auto',
        },
      ],
			'@typescript-eslint/no-unused-vars': 'off',
			'no-unused-vars': 'off',
			'unused-imports/no-unused-imports': 'error',
			'unused-imports/no-unused-vars': [
				'error',
				{
					vars: 'all',
					varsIgnorePattern: '^_',
					args: 'after-used',
					argsIgnorePattern: '^_',
				},
			],
		},
	},
	prettierConfig,
	prettierPlugin,
];
