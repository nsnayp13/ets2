import type { Meta, StoryObj } from '@storybook/angular';
import { NotificationToastComponent } from './notification-toast.component';
import { within } from '@storybook/testing-library';
import { expect } from '@storybook/jest';

const meta: Meta<NotificationToastComponent> = {
	component: NotificationToastComponent,
	title: 'NotificationToastComponent',
};
export default meta;
type Story = StoryObj<NotificationToastComponent>;

export const Primary: Story = {
	args: {},
};

export const Heading: Story = {
	args: {},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		expect(canvas.getByText(/notification-toast works!/gi)).toBeTruthy();
	},
};
