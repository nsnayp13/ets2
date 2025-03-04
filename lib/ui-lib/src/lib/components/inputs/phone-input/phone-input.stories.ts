import { Meta, StoryObj } from '@storybook/angular';
import { PhoneInputComponent } from './phone-input.component';

// Метаданные для компонента
const meta: Meta<PhoneInputComponent> = {
	title: 'Components/PhoneInput',
	component: PhoneInputComponent,
	tags: ['autodocs'],
	argTypes: {
		placeholder: { control: 'text' },
		value: { control: 'text' },
	},
};

export default meta;

// Базовый шаблон для стори
type Story = StoryObj<PhoneInputComponent>;

// Базовая стори
export const Default: Story = {
	args: {
		placeholder: 'Введите номер телефона',
		value: '',
	},
};

// Стори с предзаполненным значением
export const WithValue: Story = {
	args: {
		placeholder: 'Введите номер телефона',
		value: '+7 (999) 123-45-67',
	},
};

// Стори с кастомным плейсхолдером
export const CustomPlaceholder: Story = {
	args: {
		placeholder: 'Ваш номер...',
		value: '',
	},
};
