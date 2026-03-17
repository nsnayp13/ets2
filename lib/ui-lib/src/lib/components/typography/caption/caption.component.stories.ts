import type { Meta, StoryObj } from '@storybook/angular';
import { CaptionComponent } from './caption.component';
import { within } from '@storybook/testing-library';
import { expect } from '@storybook/jest';

const meta: Meta<CaptionComponent> = {
	component: CaptionComponent,
	title: 'CaptionComponent',
};
export default meta;
type Story = StoryObj<CaptionComponent>;

export const Primary: Story = {
	args: {
		textSize: 'text-base',
		fontWeight: 'font-normal',
		align: 'text-left',
		color: 'text-black',
	},
};

export const Heading: Story = {
	args: {
		textSize: 'text-base',
		fontWeight: 'font-normal',
		align: 'text-left',
		color: 'text-black',
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		expect(canvas.getByText(/caption works!/gi)).toBeTruthy();
	},
};
