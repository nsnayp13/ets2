import type { Meta, StoryObj } from '@storybook/angular';
import { ButtonComponent } from './button.component';

/** В select иконок «нет» = иконка не показывается (в компонент передаётся undefined). */
const NO_ICON = 'нет';

const meta: Meta<ButtonComponent> = {
	component: ButtonComponent,
	title: 'Components/Кнопка',
	args: {
		label: 'Кнопка',
		type: 'primary',
		size: 'md',
		disabled: false,
		active: false,
		iconLeft: NO_ICON,
		iconRight: NO_ICON,
	},
	argTypes: {
		type: {
			control: 'select',
			options: [
				'primary',
				'secondary',
				'outline',
				'outline-danger',
				'danger',
				'success',
				'warning',
				'info',
			],
		},
		size: {
			control: 'select',
			options: ['sm', 'md', 'lg'],
		},
		iconLeft: {
			control: 'select',
			options: [NO_ICON, 'pi pi-plus', 'pi pi-arrow-left', 'pi pi-pencil', 'pi pi-search'],
			description: 'Иконка слева',
		},
		iconRight: {
			control: 'select',
			options: [
				NO_ICON,
				'pi pi-arrow-right',
				'pi pi-check',
				'pi pi-times',
				'pi pi-external-link',
			],
			description: 'Иконка справа',
		},
	},
	render: args => ({
		props: {
			...args,
			iconLeft: args.iconLeft === NO_ICON ? undefined : args.iconLeft,
			iconRight: args.iconRight === NO_ICON ? undefined : args.iconRight,
		},
		template: `
			<lib-button
				[label]="label"
				[type]="type"
				[size]="size"
				[disabled]="disabled"
				[active]="active"
				[iconLeft]="iconLeft"
				[iconRight]="iconRight"
			></lib-button>
		`,
	}),
};
export default meta;
type Story = StoryObj<ButtonComponent>;

/** Единственная стори: тип, размер, иконка и прочее меняются в панели Controls. */
export const Button: Story = {};
