import { ChangeDetectionStrategy, Component, Input, Optional, Self } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormsModule, NgControl } from '@angular/forms';
import { CaptionComponent } from '@app/shared/components/typography/caption/caption.component';
import { IconComponent } from '@app/shared/components/icon/icon.component';

import { NgxMaskDirective } from 'ngx-mask';

@Component({
	selector: 'ets-phone-input',
	standalone: true,
	imports: [CommonModule, FormsModule, CaptionComponent, IconComponent, NgxMaskDirective],
	templateUrl: './phone-input.component.html',
	styleUrl: './phone-input.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhoneInputComponent {
	masks = [
		{ label: 'Телефон (Россия)', value: '+7 (999) 999-99-99' },
		{ label: 'Телефон (США)', value: '(999) 999-9999' },
		{ label: 'Телефон (без скобок)', value: '999-999-9999' },
	];

	isOpen = false;
	options = ['Option 1', 'Option 2', 'Option 3'];

	@Input() public size: 'large' | 'medium' | 'small' = 'medium';
	@Input() public disabled: boolean = false;
	@Input() public label: string | undefined;
	@Input() public placeholder: string = '';
	@Input() public type: 'text' | 'email' | 'number' = 'text';
	@Input() public error: string | undefined;
	@Input() public maxlength: string = '256';

	@Input() public value: any = '';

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

	form = new FormGroup({
		text: new FormControl('12345'),
	});

	changeMask() {
		console.log('changeMask');
		this.mask = '00000||00000-0000';
	}

	toggleDropdown() {
		this.isOpen = !this.isOpen;
	}

	selectOption(option: string) {
		console.log('Selected option:', option);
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
