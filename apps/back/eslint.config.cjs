const nx = require('@nx/eslint-plugin');
const baseConfig = require('../../eslint.config.cjs');

module.exports = [
  ...baseConfig,
  {ignores: ['**/dist', '**/node_modules', "**/src/**/*"]},
  {

    files: ['**/*.ts'],
    rules: {},
  },
];
