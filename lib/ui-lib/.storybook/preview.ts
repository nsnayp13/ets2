import { provideNgxMask } from 'ngx-mask';
import { applicationConfig } from '@storybook/angular';
import { provideAnimations } from '@angular/platform-browser/animations';
import { providePrimeNG } from 'primeng/config';
import { definePreset } from '@primeng/themes';
import Aura from '@primeng/themes/aura';

const maskConfig = {
	showMaskTyped: true,
	clearIfNotMatch: true,
	validation: true,
};

export const decorators = [
	applicationConfig({
		providers: [
			provideNgxMask(maskConfig),
			provideAnimations(),
			providePrimeNG({
				theme: {
					preset: definePreset(Aura, {
						semantic: {
							primary: {
								50: '{blue.50}',
								100: '{blue.100}',
								200: '{blue.200}',
								300: '{blue.300}',
								400: '{blue.400}',
								500: '{blue.500}',
								600: '{blue.600}',
								700: '{blue.700}',
								800: '{blue.800}',
								900: '{blue.900}',
								950: '{blue.950}',
							},
						},
					}),
					options: {
						darkModeSelector: false,
					},
				},
			}),
		],
	}),
];
