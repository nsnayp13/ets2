import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	forwardRef,
	Input,
	Output,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

type OptionItem = Record<string, unknown>;

@Component({
	selector: 'lib-select-button',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './select-button.component.html',
	styleUrls: ['./select-button.component.scss'],
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => SelectButtonComponent),
			multi: true,
		},
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
/**
 * Переключатель-выбор (select) в виде группы сегментированных кнопок.
 *
 * Работает как однозначный селектор и интегрируется с формами Angular через ControlValueAccessor.
 *
 * Входы (Inputs):
 * - options: список объектов-опций. По умолчанию метка берётся из `label`, значение — из `value`.
 * - optionLabel: имя свойства, используемое как отображаемая метка опции.
 * - optionValue: имя свойства, используемое как значение опции.
 * - ariaLabelledby: id элемента, описывающего группу для средств доступности.
 * - styleClass: дополнительный CSS‑класс, применяемый к каждой кнопке.
 *
 * Выходы (Outputs):
 * - valueChange: эмитится при изменении выбранного значения.
 */
export class SelectButtonComponent implements ControlValueAccessor {
	/** Список опций, отображаемых в виде кнопок */
	@Input() options: OptionItem[] = [];
	/** Ключ объекта, из которого берётся текст метки опции (по умолчанию: `label`) */
	@Input() optionLabel = 'label';
	/** Ключ объекта, из которого берётся значение опции (по умолчанию: `value`) */
	@Input() optionValue = 'value';
	/** Идентификатор элемента, описывающего группу для скринридеров */
	@Input() ariaLabelledby?: string;
	/** Дополнительный CSS‑класс, применяемый к каждой кнопке помимо классов состояния */
	@Input() styleClass = '';

	/** Эмитит выбранное значение при изменении */
	@Output() valueChange = new EventEmitter<unknown>();

	private innerValue: unknown = null;
	private isDisabled = false;

	// ControlValueAccessor
	onChange: (val: unknown) => void = () => {};
	onTouched: () => void = () => {};

	/** Записывает значение из модели формы в компонент */
	writeValue(value: unknown): void {
		this.innerValue = value;
	}
	/** Регистрирует колбэк для передачи изменений значения в модель формы */
	registerOnChange(fn: (val: unknown) => void): void {
		this.onChange = fn;
	}
	/** Регистрирует колбэк для пометки контрола как «затронутый» (touched) */
	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}
	/** Включает или отключает компонент через API форм */
	setDisabledState(isDisabled: boolean): void {
		this.isDisabled = isDisabled;
	}

	// API
	/** Возвращает отображаемую метку для указанной опции */
	getLabel(opt: OptionItem): string {
		const label = opt?.[this.optionLabel];
		return typeof label === 'string' ? label : String(label ?? '');
	}
	/** Возвращает значение для указанной опции */
	getValue(opt: OptionItem): unknown {
		return opt?.[this.optionValue];
	}
	/** Проверяет, выбрана ли данная опция в текущий момент */
	isSelected(opt: OptionItem): boolean {
		return this.innerValue === this.getValue(opt);
	}
	/** Выбирает опцию и при изменении уведомляет формы и эмитит valueChange */
	onSelect(opt: OptionItem): void {
		if (this.isDisabled) return;
		const val = this.getValue(opt);
		if (this.innerValue === val) return; // no change
		this.innerValue = val;
		this.onChange(val);
		this.valueChange.emit(val);
		this.onTouched();
	}

	trackByIndex = (_: number, __: OptionItem) => _;

	/** Вычисляет CSS‑классы для кнопки с учётом выбранного состояния и позиции */
	buttonClass(opt: OptionItem, index: number): Record<string, boolean | string> {
		const selected = this.isSelected(opt);
		return {
			[this.styleClass]: !!this.styleClass,
			'bg-primary-600 text-white border-primary-600 hover:bg-primary-700': selected,
			'bg-blue-500': selected,
			'bg-white text-gray-700 border-gray-300 hover:bg-gray-50': !selected,
			'rounded-l-md': index === 0,
			'rounded-r-md': index === this.options.length - 1,
			'border-l-0': index > 0,
			'opacity-50 cursor-not-allowed': this.isDisabled,
		};
	}
}
