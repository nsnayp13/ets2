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
import { IconComponent } from '@app/shared/components/icon/icon.component';
import { CaptionComponent } from '@app/shared/components/typography/caption/caption.component';

@Component({
	selector: 'ets-input',
	standalone: true,
	imports: [CommonModule, IconComponent, CaptionComponent],
	templateUrl: './input.component.html',
	styleUrl: './input.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputComponent {
	@Input() public size: 'large' | 'medium' | 'small' = 'medium';
	@Input() public disabled = false;
	@Input() public label: string | undefined;
	@Input() public placeholder = '';
	@Input() public type: 'text' | 'email' | 'number' = 'text';
	@Input() public error: string | undefined;
	@Input() public maxlength = '256';
	@Input() hasError = false;

	@Input() public value: any = '';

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

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	protected onChange(value: string) {}
	protected onTouched() {}

	protected onFocus(e: any) {
		this.focusInput.emit(e);
	}
	protected onBlur(e: any) {
		this.blurInput.emit(e);
	}
}
