import type { Meta, StoryObj } from '@storybook/angular';
import { PhoneInputComponent } from './phone-input.component';
import { within } from '@storybook/testing-library';
import { expect } from '@storybook/jest';

const meta: Meta<PhoneInputComponent> = {
	component: PhoneInputComponent,
	title: 'PhoneInputComponent',
};
export default meta;
type Story = StoryObj<PhoneInputComponent>;

export const Primary: Story = {
	args: {
		size: 'medium',
		disabled: false,
		placeholder: '',
		type: 'text',
		maxlength: '256',
		value: '',
	},
};

export const Heading: Story = {
	args: {
		size: 'medium',
		disabled: false,
		placeholder: '',
		type: 'text',
		maxlength: '256',
		value: '',
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		expect(canvas.getByText(/phone-input works!/gi)).toBeTruthy();
	},
};
