import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	Input,
	Optional,
	Output,
	Self,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgControl } from '@angular/forms';
import { CaptionComponent } from '@app/shared/components/typography/caption/caption.component';
import { IconComponent } from '@app/shared/components/icon/icon.component';

@Component({
	selector: 'ets-password',
	standalone: true,
	imports: [CommonModule, CaptionComponent, IconComponent],
	templateUrl: './password.component.html',
	styleUrl: './password.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordComponent {
	@Input() public size: 'large' | 'medium' | 'small' = 'medium';
	@Input() public disabled: boolean = false;
	@Input() public label: string | undefined;
	@Input() public placeholder: string = '';
	@Input() public error: string | undefined;
	@Input() hasError = false;

	public type: 'text' | 'password' = 'password';
	public value: any = '';

	@Output() public focusInput = new EventEmitter<any>();
	@Output() public blurInput = new EventEmitter<any>();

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

	/**
	 * Write form value to the DOM element (model => view)
	 */
	public writeValue(value: any): void {
		this.value = value;
	}

	/**
	 * Write form disabled state to the DOM element (model => view)
	 */
	public setDisabledState(isDisabled: boolean): void {
		this.disabled = isDisabled;
	}

	/**
	 * Update form when DOM element value changes (view => model)
	 */
	public registerOnChange(fn: any): void {
		// Store the provided function as an internal method.
		this.onChange = fn;
	}

	/**
	 * Update form when DOM element is blurred (view => model)
	 */
	public registerOnTouched(fn: any): void {
		// Store the provided function as an internal method.
		this.onTouched = fn;
	}

	protected onChange(value: string) {
		console.warn(value);
	}

	protected onTouched() {}

	public onChangeVisibility() {
		this.type = this.type === 'text' ? 'password' : 'text';
	}

	protected onFocus(e: any) {
		this.focusInput.emit(e);
	}

	public onBlur(e: any) {
		this.blurInput.emit(e);
	}
}
