import type { Meta, StoryObj } from '@storybook/angular';
import { SearchInputComponent } from './search-input.component';
import { within } from '@storybook/testing-library';
import { expect } from '@storybook/jest';

const meta: Meta<SearchInputComponent> = {
	component: SearchInputComponent,
	title: 'SearchInputComponent',
};
export default meta;
type Story = StoryObj<SearchInputComponent>;

export const Primary: Story = {
	args: {
		size: 'md',
		disabled: false,
		value: '',
		clear: false,
		placeholder: 'Поиск',
	},
};

export const Heading: Story = {
	args: {
		size: 'md',
		disabled: false,
		value: '',
		clear: false,
		placeholder: 'Поиск',
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		expect(canvas.getByText(/search-input works!/gi)).toBeTruthy();
	},
};
