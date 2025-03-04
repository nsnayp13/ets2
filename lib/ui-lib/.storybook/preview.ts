import { provideNgxMask } from 'ngx-mask';
import { applicationConfig } from '@storybook/angular';

const maskConfig = {
	showMaskTyped: true,
	clearIfNotMatch: true,
	validation: true,
};

export const decorators = [
	applicationConfig({
		providers: [provideNgxMask(maskConfig)],
	}),
];
