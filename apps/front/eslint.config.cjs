const nx = require('@nx/eslint-plugin');
const baseConfig = require('../../eslint.config.cjs');

module.exports = [
  ...baseConfig,
  {ignores: ['**/assets/**/*']},
  {
    files: ['**/*.ts'],
    rules: {},
    overrides: [
      {
        files: ["*.ts"],
        parser: "@typescript-eslint/parser",
        parserOptions: {
          sourceType: "module",
          errorOnUnknownASTType: true,
          errorOnTypeScriptSyntacticAndSemanticIssues: true,
          warnOnUnsupportedTypeScriptVersion: false,
          ecmaVersion: 6,
          project: "tsconfig.json"
        },
        plugins: [
          "@typescript-eslint",
          "rxjs",
          "unicorn",
          "import",
          "rxjs-angular"
        ],
        extends: [
          "plugin:@nx/angular",
          "plugin:@angular-eslint/template/process-inline-templates"
        ],
        settings: {
          "import/parsers": {
            "@typescript-eslint/parser": [".ts"]
          }
        },
        rules: {
          "@angular-eslint/directive-selector": ["error", {"type": "attribute", "prefix": "app", "style": "camelCase"}],
          "@angular-eslint/component-selector": ["error", {"type": "element", "prefix": "app", "style": "kebab-case"}],
          "lines-between-class-members": "off",
          "@typescript-eslint/lines-between-class-members": ["error", "always", {
            "exceptAfterSingleLine": true,
            "exceptAfterOverload": true
          }],
          "padding-line-between-statements": "off",
          "@typescript-eslint/padding-line-between-statements": [
            "error",
            {"blankLine": "always", "prev": "*", "next": "block"},
            {"blankLine": "always", "prev": "block", "next": "*"},
            {"blankLine": "always", "prev": "*", "next": "block-like"},
            {"blankLine": "always", "prev": "block-like", "next": "*"},
            {"blankLine": "always", "prev": "*", "next": "return"},
            {"blankLine": "always", "prev": "directive", "next": "*"},
            {"blankLine": "always", "prev": "*", "next": ["interface", "type"]},
            {"blankLine": "always", "prev": ["const", "let", "var"], "next": "*"},
            {"blankLine": "any", "prev": ["const", "let", "var", "export"], "next": ["const", "let", "var", "export"]},
            {"blankLine": "any", "prev": "*", "next": ["case", "default"]},
            {"blankLine": "any", "prev": ["case", "default"], "next": "*"},
            {"blankLine": "any", "prev": "*", "next": "class"},
            {"blankLine": "any", "prev": "class", "next": "*"},
            {"blankLine": "any", "prev": "directive", "next": "directive"}
          ],
          "rxjs/no-compat": "error",
          "rxjs/no-connectable": "error",
          "rxjs/no-ignored-observable": "error",
          "rxjs/no-topromise": "error",
          "rxjs-angular/prefer-takeuntil": ["error", {
            "alias": ["untilDestroyed"],
            "checkComplete": true,
            "checkDecorators": ["Component", "UntilDestroy"],
            "checkDestroy": false
          }],
          "unicorn/prefer-string-slice": "error",
          "unicorn/no-array-push-push": "error",
          "unicorn/require-number-to-fixed-digits-argument": "error",
          "unicorn/no-empty-file": "error",
          "unicorn/new-for-builtins": "error",
          "unicorn/no-unsafe-regex": "error",
          "unicorn/filename-case": ["error", {"case": "kebabCase"}],
          "@typescript-eslint/naming-convention": [
            "warn",
            {
              "selector": "default",
              "format": ["camelCase", "PascalCase"],
              "leadingUnderscore": "allow",
              "trailingUnderscore": "allow"
            },
            {
              "selector": "variable",
              "format": ["camelCase", "PascalCase", "UPPER_CASE"],
              "leadingUnderscore": "allow",
              "trailingUnderscore": "allow"
            },
            {"selector": "typeLike", "format": ["PascalCase", "UPPER_CASE"]},
            {"selector": "property", "format": ["camelCase", "PascalCase"]},
            {
              "selector": ["classProperty", "objectLiteralProperty", "typeProperty", "classMethod", "objectLiteralMethod", "typeMethod", "accessor", "enumMember"],
              "format": null,
              "modifiers": ["requiresQuotes"]
            },
            {"selector": "interface", "format": ["PascalCase"], "custom": {"regex": "^I[A-Z]", "match": true}}
          ],
          "@typescript-eslint/ban-ts-comment": "warn",
          "@typescript-eslint/no-empty-function": "warn",
          "@typescript-eslint/no-use-before-define": ["error", {
            "functions": false,
            "classes": false,
            "variables": true,
            "enums": true,
            "typedefs": true
          }],
          "no-shadow": "off",
          "@typescript-eslint/no-shadow": ["warn"],
          "@typescript-eslint/no-explicit-any": "off"
        }
      },
      {
        files: ["*.html"],
        extends: [],
        plugins: ["@html-eslint"],
        parser: "@html-eslint/parser",
        rules: {
          "spaced-comment": "off",
          "@html-eslint/no-duplicate-attrs": "warn",
          "@html-eslint/no-duplicate-id": "error",
          "@html-eslint/no-inline-styles": "warn",
          "@html-eslint/no-obsolete-tags": "error",
          "@html-eslint/no-target-blank": "error",
          "@html-eslint/require-button-type": "off",
          "@html-eslint/require-li-container": "warn",
          "@html-eslint/no-multiple-h1": "error",
          "@html-eslint/require-lang": "error",
          "@html-eslint/require-title": "error",
          "@html-eslint/no-abstract-roles": "error",
          "@html-eslint/no-accesskey-attrs": "error",
          "@html-eslint/no-aria-hidden-body": "error",
          "@html-eslint/no-non-scalable-viewport": "error",
          "@html-eslint/no-positive-tabindex": "error",
          "@html-eslint/require-frame-title": "error",
          "@html-eslint/require-img-alt": "error",
          "@html-eslint/require-meta-viewport": "error",
          "@html-eslint/id-naming-convention": ["warn", "kebab-case"],
          "@html-eslint/element-newline": "error",
          "@html-eslint/no-extra-spacing-attrs": ["error", {"enforceBeforeSelfClose": true}],
          "@html-eslint/no-multiple-empty-lines": "error",
          "@html-eslint/no-trailing-spaces": "error",
          "@html-eslint/quotes": "error"
        }
      }
    ]
  },
];
