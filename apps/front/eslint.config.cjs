const nx = require('@nx/eslint-plugin');
const {join} = require("path");
const baseConfig = require('../../eslint.config.cjs');
const angularESLint = require('@angular-eslint/eslint-plugin');
// const rxjsPlugin = require('eslint-plugin-rxjs-angular');
// const typescriptESLint = require('@typescript-eslint/eslint-plugin');
module.exports = [
    ...baseConfig,
    ...nx.configs['flat/angular'],
    ...nx.configs['flat/angular-template'],
    {
        files: ['apps/front/src/app/**/*.ts'],

        plugins: {
            '@angular-eslint': angularESLint,
            //'rxjs-angular': rxjsPlugin
        },
        // languageOptions: {
        //     parser: typescriptESLint.parser,
        //     ecmaVersion: 'latest',
        //     sourceType: 'module',
        //     parserOptions: {
        //         project: join(__dirname, "./tsconfig.app.json")
        //
        //     },
        // },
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
            //"rxjs-angular/prefer-async-pipe": "error"
        },
    },
    {
        // Игнорируем ненужные файлы
        ignores: ['**/*.spec.ts', '**/assets/**/*', 'jest.config.ts'],
    },
    {
        files: ['**/*.html'],
        // Override or add rules here
        rules: {},

    },
];
