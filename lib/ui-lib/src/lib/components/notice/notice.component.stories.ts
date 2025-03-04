import type { Meta, StoryObj } from '@storybook/angular';
import { NoticeComponent } from './notice.component';
import { within } from '@storybook/testing-library';
import { expect } from '@storybook/jest';

const meta: Meta<NoticeComponent> = {
	component: NoticeComponent,
	title: 'NoticeComponent',
};
export default meta;
type Story = StoryObj<NoticeComponent>;

export const Primary: Story = {
	args: {
		type: 'ok',
		isLabeled: true,
	},
};

export const Heading: Story = {
	args: {
		type: 'ok',
		isLabeled: true,
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		expect(canvas.getByText(/notice works!/gi)).toBeTruthy();
	},
};
