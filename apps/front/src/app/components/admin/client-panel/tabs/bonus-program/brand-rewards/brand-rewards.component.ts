import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	effect,
	inject,
	Input,
	OnChanges,
	OnDestroy,
	signal,
	SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	AbstractControl,
	FormArray,
	FormBuilder,
	FormGroup,
	ReactiveFormsModule,
} from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { BrandLookupComponent } from '../../level_prices/brand-lookup/brand-lookup.component';
import { Subscription } from 'rxjs';

@Component({
	selector: 'ets-brand-rewards',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ButtonModule,
		SelectModule,
		ControlWrapComponent,
		BrandLookupComponent,
	],
	templateUrl: './brand-rewards.component.html',
	styleUrls: ['./brand-rewards.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandRewardsComponent implements OnChanges, OnDestroy {
	private readonly fb = new FormBuilder();
	private readonly cdr = inject(ChangeDetectorRef);
	private arrayChangesSubscription?: Subscription;

	@Input() rewardsArray!: FormArray;
	@Input() onRemove?: (index: number) => void;
	@Input() disabled = false;

	// Сигнал для отслеживания изменений длины массива
	private arrayLengthSignal = signal<number>(0);

	// Список опций процентов (1%, 1.5%, 2% и т.п.)
	percentOptions = [
		{ label: '0.5%', value: 0.5 },
		{ label: '1%', value: 1 },
		{ label: '1.5%', value: 1.5 },
		{ label: '2%', value: 2 },
		{ label: '3%', value: 3 },
	];

	/**
	 * Приводит AbstractControl к FormGroup для использования в шаблоне
	 */
	getFormGroup(control: AbstractControl): FormGroup | null {
		return control instanceof FormGroup ? control : null;
	}

	/**
	 * Удаляет строку вознаграждения по индексу
	 */
	removeRewardRow(index: number): void {
		if (this.onRemove) {
			this.onRemove(index);
		} else if (index >= 0 && index < this.rewardsArray.length) {
			this.rewardsArray.removeAt(index);
			this.updateArrayLength();
		}
		// Обновляем UI после удаления
		this.cdr.detectChanges();
	}

	/**
	 * Проверяет, есть ли строки вознаграждений
	 */
	hasRows(): boolean {
		return this.rewardsArray && this.rewardsArray.length > 0;
	}

	/**
	 * Получает ошибки поля
	 */
	getFieldErrors(
		formGroup: AbstractControl | null,
		fieldName: string,
	): { message: string } | null {
		if (!formGroup || !(formGroup instanceof FormGroup)) {
			return null;
		}
		const control = formGroup.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) {
			return null;
		}
		if (control.hasError('required')) {
			return { message: 'Обязательное поле' };
		}
		return { message: 'Неверное значение' };
	}

	/**
	 * Проверяет, валидно ли поле
	 */
	isControlInvalid(formGroup: AbstractControl | null, fieldName: string): boolean {
		if (!formGroup || !(formGroup instanceof FormGroup)) {
			return false;
		}
		const control = formGroup.get(fieldName);
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	constructor() {
		// Реагируем на изменения длины массива
		effect(() => {
			// При изменении длины обновляем UI
			this.cdr.markForCheck();
		});
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['rewardsArray'] && this.rewardsArray) {
			// Отписываемся от предыдущей подписки
			if (this.arrayChangesSubscription) {
				this.arrayChangesSubscription.unsubscribe();
			}

			// Обновляем сигнал длины массива
			this.updateArrayLength();

			// Подписываемся на изменения FormArray (добавление/удаление элементов)
			// valueChanges срабатывает при изменении значений, но не при добавлении/удалении
			// Поэтому также используем markForCheck при каждом изменении
			this.arrayChangesSubscription = this.rewardsArray.valueChanges.subscribe(() => {
				this.updateArrayLength();
				this.cdr.markForCheck();
			});

			// Немедленно обновляем UI при изменении входного параметра
			this.cdr.markForCheck();
		}
	}

	/**
	 * Обновляет сигнал длины массива для отслеживания изменений
	 */
	private updateArrayLength(): void {
		if (this.rewardsArray) {
			this.arrayLengthSignal.set(this.rewardsArray.length);
		}
	}

	/**
	 * TrackBy функция для *ngFor - отслеживает элементы по индексу
	 */
	trackByIndex(index: number): number {
		return index;
	}

	ngOnDestroy(): void {
		if (this.arrayChangesSubscription) {
			this.arrayChangesSubscription.unsubscribe();
		}
	}
}
