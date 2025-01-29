import type { Meta, StoryObj } from '@storybook/angular';
import { HeadlineComponent } from './headline.component';
import { within } from '@storybook/testing-library';
import { expect } from '@storybook/jest';

const meta: Meta<HeadlineComponent> = {
	component: HeadlineComponent,
	title: 'HeadlineComponent',
};
export default meta;
type Story = StoryObj<HeadlineComponent>;

export const Primary: Story = {
	args: {
		size: 'h1',
		weight: 'semi-bold',
	},
};

export const Heading: Story = {
	args: {
		size: 'h1',
		weight: 'semi-bold',
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		expect(canvas.getByText(/headline works!/gi)).toBeTruthy();
	},
};
