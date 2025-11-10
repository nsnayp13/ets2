import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	Input,
	OnInit,
	Output,
	Optional,
	Self,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormsModule, NgControl } from '@angular/forms';

import { NgxMaskDirective } from 'ngx-mask';
import { CaptionComponent } from '../../typography/caption/caption.component';
import { IconComponent } from '../../icon/icon.component';

@Component({
	selector: 'lib-phone-input',
	standalone: true,
	imports: [CommonModule, FormsModule, CaptionComponent, IconComponent, NgxMaskDirective],
	templateUrl: './phone-input.component.html',
	styleUrl: './phone-input.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhoneInputComponent implements OnInit {
	// Можно переопределить из родителя: [{ label, value }]
	@Input() public masks: Array<{ label: string; value: string }> = [
		{ label: 'Россия', value: '+7 (999) 999-99-99' },
	];

	@Output() public maskSelected = new EventEmitter<{ label: string; value: string }>();

	isOpen = false;

	@Input() public size: 'large' | 'medium' | 'small' = 'medium';
	@Input() public disabled: boolean = false;
	@Input() public label: string | undefined;
	@Input() public placeholder: string = '';
	@Input() public type: 'text' | 'email' | 'number' = 'text';
	@Input() public error: string | undefined;
	@Input() public maxlength: string = '256';

	@Input() public value: any = '';

	ngOnInit() {
		// Инициализируем код страны из первой маски или текущей маски
		if (this.masks && this.masks.length > 0) {
			this.countryCode = this.extractCountryCode(this.masks[0].value);
			this.mask = this.masks[0].value;
			this.localMask = this.extractLocalMask(this.mask);
			this.selectedLabel = this.masks[0].label ?? null;
			// Уведомляем родительский компонент о начальной маске
			this.maskSelected.emit(this.masks[0]);
		} else if (this.mask) {
			this.countryCode = this.extractCountryCode(this.mask);
			this.localMask = this.extractLocalMask(this.mask);
		}
	}

	public constructor(
		// Retrieve the dependency only from the local injector,
		// not from parent or ancestors.
		@Self()
		// We want to be able to use the component without a form,
		// so we mark the dependency as optional.
		@Optional()
		private readonly ngControl: NgControl,
	) {
		if (this.ngControl) {
			this.ngControl.valueAccessor = this;
		}
	}

	mask = '(999) 999-99-99';
	localMask = '(999) 999-99-99';
	countryCode = '+7'; // Код страны по умолчанию

	// Маппинг кода страны на ISO код флага (уникальные ключи)
	private countryCodeToFlag: Record<string, string> = {
		'+7': 'ru',
		'+375': 'by',
	};

	form = new FormGroup({
		text: new FormControl('12345'),
	});

	selectedLabel: string | null = null;

	/**
	 * Возвращает путь к флагу на основе кода страны + выбранной маски (для +7 различаем РФ/КЗ по label)
	 */
	getFlagPath(): string {
		let flagCode = this.countryCodeToFlag[this.countryCode] || 'ru';
		if (this.countryCode === '+7' && this.selectedLabel) {
			flagCode = this.selectedLabel.includes('Казахстан') ? 'kz' : 'ru';
		}
		return `/assets/images/flags/${flagCode}.png`;
	}

	/**
	 * Извлекает код страны из маски (например, "+375 (99) 999-99-99" -> "+375")
	 * Извлекает все цифры после "+" до первого нецифрового символа
	 */
	private extractCountryCode(maskValue: string): string {
		const match = maskValue.match(/^\+(\d+)/);
		return match ? `+${match[1]}` : '+7';
	}

	private extractLocalMask(maskValue: string): string {
		return maskValue.replace(/^\+\d+\s*/, '');
	}

	changeMask() {
		// оставлено для совместимости; конкретная маска выбирается из списка masks
	}

	toggleDropdown() {
		this.isOpen = !this.isOpen;
	}

	selectOption(option: { label: string; value: string }) {
		if (option?.value) {
			this.mask = option.value;
			this.countryCode = this.extractCountryCode(option.value);
			this.localMask = this.extractLocalMask(option.value);
			this.selectedLabel = option.label ?? null;
			// Уведомляем родительский компонент о выборе маски
			this.maskSelected.emit(option);
		}
		this.isOpen = false; // Закрываем dropdown после выбора
	}

	public writeValue(value: any): void {
		this.value = value;
	}

	public setDisabledState(isDisabled: boolean): void {
		this.disabled = isDisabled;
	}

	public registerOnChange(fn: any): void {
		// Store the provided function as an internal method.
		this.onChange = fn;
	}

	public registerOnTouched(fn: any): void {
		// Store the provided function as an internal method.
		this.onTouched = fn;
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	protected onChange(value: string) {}

	protected onTouched() {}
}
