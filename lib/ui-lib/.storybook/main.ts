import type { StorybookConfig } from '@storybook/angular';
import { TsconfigPathsPlugin } from 'tsconfig-paths-webpack-plugin';
import * as path from 'node:path';

const config: StorybookConfig = {
	// stories: ['../src/app/**/*.@(mdx|stories.@(js|jsx|ts|tsx))'],
  stories: ['../src/lib/**/*.stories.@(js|jsx|ts|tsx|mdx)'],
  addons: ['@storybook/addon-essentials', '@storybook/addon-interactions'],
	framework: {
		name: '@storybook/angular',
    options: {},
	},
  webpackFinal: async (config) => {
    if (!config.resolve) config.resolve = {};
    if (!config.resolve.plugins) config.resolve.plugins = [];

    config.resolve.plugins.push(
      new TsconfigPathsPlugin()
    );

    // Отключаем разделение чанков
    if (config.optimization) {
      config.optimization.splitChunks = false;
    }

    return config;
  },
};

export default config;

// To customize your webpack configuration you can use the webpackFinal field.
// Check https://storybook.js.org/docs/react/builders/webpack#extending-storybooks-webpack-config
// and https://nx.dev/recipes/storybook/custom-builder-configs
