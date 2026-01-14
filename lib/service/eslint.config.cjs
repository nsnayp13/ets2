// eslint.config.cjs
const baseConfig = require('../../eslint.base.config.cjs');

module.exports = [
	...baseConfig,
	{
		files: ['**/*.ts'],
		rules: {
			'@typescript-eslint/no-explicit-any': 'off',
			'prettier/prettier': 'error',
		},
	},
	{
		ignores: [
			'**/*.spec.ts',
			'test/**/*',
			'**/*_entity_old/**/*',
			'**/odata_ka/**/*',
			'**/odata_alfa/**/*',
			'**/odata_ka/**/*.d.ts',
			'**/odata_alfa/**/*.d.ts',
		],
	},
];
