import { ChangeDetectionStrategy, Component, computed, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { Textarea } from 'primeng/textarea';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';

interface SelectOption {
	label: string;
	value: number | string;
}

@Component({
	selector: 'ets-meets-form',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		SelectModule,
		DatePicker,
		InputTextModule,
		InputNumberModule,
		ButtonModule,
		Textarea,
		ControlWrapComponent,
	],
	templateUrl: './meets-form.component.html',
	styleUrl: './meets-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MeetsFormComponent implements OnInit {
	private readonly fb = new FormBuilder();

	// TODO: заменить мок-данные на реальные опции из API/входных параметров
	addressOptions = signal<SelectOption[]>([]);
	aggregatorOptions = signal<SelectOption[]>([]);

	// Реактивная форма
	meetsForm!: FormGroup;

	// Файлы картинок
	images = signal<File[]>([]);

	// Computed для проверки валидности полей
	isAddressInvalid = computed(() => {
		const control = this.meetsForm?.get('addressId');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isDateInvalid = computed(() => {
		const control = this.meetsForm?.get('meetDate');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isAggregatorInvalid = computed(() => {
		const control = this.meetsForm?.get('aggregatorId');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isQuantityInvalid = computed(() => {
		const control = this.meetsForm?.get('quantity');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isPotentialInvalid = computed(() => {
		const control = this.meetsForm?.get('potential');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isSpecializationInvalid = computed(() => {
		const control = this.meetsForm?.get('specialization');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isGrowthPointsInvalid = computed(() => {
		const control = this.meetsForm?.get('growthPoints');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isWirksamSales3mInvalid = computed(() => {
		const control = this.meetsForm?.get('wirksamSales3m');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isWirksamSalesInvalid = computed(() => {
		const control = this.meetsForm?.get('wirksamSales');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isDescriptionInvalid = computed(() => {
		const control = this.meetsForm?.get('description');
		return control ? control.invalid && (control.touched || control.dirty) : false;
	});

	isFormInvalid = computed(() => {
		return this.meetsForm ? this.meetsForm.invalid : true;
	});

	// Computed для получения ошибок полей
	addressErrors = computed(() => this.getFieldErrors('addressId'));
	dateErrors = computed(() => this.getFieldErrors('meetDate'));
	aggregatorErrors = computed(() => this.getFieldErrors('aggregatorId'));
	quantityErrors = computed(() => this.getFieldErrors('quantity'));
	potentialErrors = computed(() => this.getFieldErrors('potential'));
	specializationErrors = computed(() => this.getFieldErrors('specialization'));
	growthPointsErrors = computed(() => this.getFieldErrors('growthPoints'));
	wirksamSales3mErrors = computed(() => this.getFieldErrors('wirksamSales3m'));
	wirksamSalesErrors = computed(() => this.getFieldErrors('wirksamSales'));
	descriptionErrors = computed(() => this.getFieldErrors('description'));

	private getFieldErrors(fieldName: string): { message: string } | null {
		const control = this.meetsForm?.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) {
			return null;
		}
		if (control.hasError('required')) {
			return { message: 'Поле обязательно для заполнения' };
		}
		if (control.hasError('min')) {
			const min = control.errors['min'].min;
			return { message: `Минимальное значение: ${min}` };
		}
		if (control.hasError('minlength')) {
			const requiredLength = control.errors['minlength'].requiredLength;
			return { message: `Минимальная длина: ${requiredLength} символов` };
		}
		return { message: 'Неверное значение' };
	}

	ngOnInit(): void {
		this.meetsForm = this.fb.group({
			addressId: [null, Validators.required],
			meetDate: [null, Validators.required],
			aggregatorId: [null, Validators.required],
			quantity: [null, [Validators.required, Validators.min(1)]],
			potential: [null, [Validators.required, Validators.min(0)]],
			specialization: ['', [Validators.required, Validators.minLength(1)]],
			growthPoints: ['', [Validators.required, Validators.minLength(1)]],
			wirksamSales3m: ['', [Validators.required, Validators.minLength(1)]],
			wirksamSales: ['', [Validators.required, Validators.minLength(1)]],
			description: ['', [Validators.required, Validators.minLength(1)]],
		});
	}

	onFilesSelected(event: Event): void {
		const target = event.target as HTMLInputElement;
		const files = Array.from(target.files ?? []);
		if (!files.length) {
			return;
		}
		const current = this.images();
		// Добавляем новые файлы, избегая дубликатов по имени и размеру
		const merged = [...current];
		for (const file of files) {
			const exists = merged.some(
				f =>
					f.name === file.name &&
					f.size === file.size &&
					f.lastModified === file.lastModified,
			);
			if (!exists) {
				merged.push(file);
			}
		}
		this.images.set(merged);
		// Сбрасываем input, чтобы можно было выбрать те же файлы снова при необходимости
		target.value = '';
	}

	removeImage(index: number): void {
		const current = this.images();
		if (index < 0 || index >= current.length) {
			return;
		}
		const next = [...current];
		next.splice(index, 1);
		this.images.set(next);
	}

	onSave(): void {
		// Помечаем все поля как touched, чтобы отобразить валидацию
		if (this.meetsForm) {
			Object.keys(this.meetsForm.controls).forEach(key => {
				this.meetsForm.get(key)?.markAsTouched();
			});
		}

		if (this.isFormInvalid() || !this.meetsForm) {
			return;
		}
	}
}
