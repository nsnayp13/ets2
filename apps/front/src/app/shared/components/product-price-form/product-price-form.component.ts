import { Component, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { ProductPriceFormData, PartnerOption } from './product-price-form.interface';
import { FormBuilderService } from './form-builder.service';
import { FormFieldConfig, TypedFormConfig } from './form-builder.interface';
import { ProductPriceFormConfig } from './product-price-form.config';
import { PartnersService } from './partner.service';
import { updateConstraintFieldOptions } from './form-config.helper';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { CardComponent } from '@ui/components/card/card.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';

@UntilDestroy()
@Component({
	selector: 'ets-product-price-form',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ButtonComponent,
		CardComponent,
		HeadlineComponent,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
		InputTextModule,
		SelectModule,
		ToggleSwitchModule,
	],
	templateUrl: './product-price-form.component.html',
	styleUrl: './product-price-form.component.scss',
})
export class ProductPriceFormComponent implements OnInit {
	@Input() initialData: ProductPriceFormData | null = null;
	@Input() isEditMode = false;
	@Input() loading = false;

	@Output() formSubmit = new EventEmitter<ProductPriceFormData>();
	@Output() formCancel = new EventEmitter<void>();

	public productPriceForm!: FormGroup;
	public formConfig: TypedFormConfig<ProductPriceFormData> = ProductPriceFormConfig;
	public formErrors = signal<Record<string, string>>({});
	public isSubmitting = signal<boolean>(false);
	public partners = signal<PartnerOption[]>([]);
	public partnersLoading = signal<boolean>(true);

	constructor(
		private readonly formBuilderService: FormBuilderService,
		private readonly partnersService: PartnersService,
	) {}

	ngOnInit(): void {
		// Сначала инициализируем форму с пустыми партнерами
		this.initializeForm();
		this.setupFormValidation();
		this.loadPartners();
	}

	private loadPartners(): void {
		this.partnersLoading.set(true);

		this.partnersService
			.getPartners()
			.pipe(untilDestroyed(this))
			.subscribe({
				next: partners => {
					this.partners.set(partners);
					this.updateFormConfig(partners);
					this.partnersLoading.set(false);
				},
				error: () => {
					this.partners.set([]);
					this.partnersLoading.set(false);
				},
			});
	}

	private updateFormConfig(partners: PartnerOption[]): void {
		// Обновляем конфигурацию формы с загруженными партнерами
		this.formConfig = {
			...this.formConfig,
			partner: updateConstraintFieldOptions(this.formConfig.partner, partners),
		};

		// Пересоздаем форму с новыми опциями
		this.initializeForm();
	}

	private initializeForm(): void {
		this.productPriceForm = this.formBuilderService.buildTypedForm(
			this.formConfig,
			this.initialData,
		);
	}

	private setupFormValidation(): void {
		if (this.productPriceForm) {
			this.productPriceForm.valueChanges.pipe(untilDestroyed(this)).subscribe(() => {
				this.updateFormErrors();
			});
		}
	}

	// Методы для работы с полями формы
	public getFieldConfig(fieldName: string): FormFieldConfig {
		return this.formConfig[fieldName as keyof ProductPriceFormData];
	}

	public getFieldOptions(fieldName: string): { value: string | number; label: string }[] {
		const fieldConfig = this.getFieldConfig(fieldName);
		return this.formBuilderService.getOptions(fieldConfig);
	}

	public isConstraintField(fieldName: string): boolean {
		const fieldConfig = this.getFieldConfig(fieldName);
		return this.formBuilderService.isConstraintField(fieldConfig);
	}

	public isNumberField(fieldName: string): boolean {
		const fieldConfig = this.getFieldConfig(fieldName);
		return this.formBuilderService.isNumberField(fieldConfig);
	}

	public getInputType(fieldName: string): 'text' | 'email' | 'number' {
		const fieldConfig = this.getFieldConfig(fieldName);
		return this.formBuilderService.getInputType(fieldConfig);
	}

	private updateFormErrors(): void {
		const errors: Record<string, string> = {};

		Object.keys(this.productPriceForm.controls).forEach(key => {
			const control = this.productPriceForm.get(key);
			if (control && control.errors && (control.dirty || control.touched)) {
				if (control.errors['required']) {
					errors[key] = 'Это поле обязательно для заполнения';
				} else if (control.errors['minlength']) {
					errors[key] =
						`Минимальная длина: ${control.errors['minlength'].requiredLength} символов`;
				} else if (control.errors['maxlength']) {
					errors[key] =
						`Максимальная длина: ${control.errors['maxlength'].requiredLength} символов`;
				} else if (control.errors['min']) {
					errors[key] = `Минимальное значение: ${control.errors['min'].min}`;
				} else if (control.errors['max']) {
					errors[key] = `Максимальное значение: ${control.errors['max'].max}`;
				}
			}
		});

		this.formErrors.set(errors);
	}

	public getControl(name: string) {
		return this.productPriceForm.get(name);
	}

	public hasError(fieldName: string): boolean {
		const control = this.getControl(fieldName);
		return !!(control && control.errors && (control.dirty || control.touched));
	}

	public getErrorMessage(fieldName: string): string {
		return this.formErrors()[fieldName] || '';
	}

	public onSubmit(): void {
		if (this.productPriceForm.invalid) {
			this.markAllFieldsAsTouched();
			return;
		}

		this.isSubmitting.set(true);

		const formData: ProductPriceFormData = {
			id: this.productPriceForm.value.id || null,
			name: this.productPriceForm.value.name || '',
			partner: {
				id: Number(this.productPriceForm.value.partner) || 0,
				title: this.getPartnerTitle(this.productPriceForm.value.partner || ''),
			},
			price_code1c: this.productPriceForm.value.price_code1c || '',
			status: this.productPriceForm.value.status || '',
			update_days: this.productPriceForm.value.update_days || 0,
			delivery_days: this.productPriceForm.value.delivery_days || 0,
			multiplicity_sale_template_id:
				this.productPriceForm.value.multiplicity_sale_template_id || null,
			currency_value: this.productPriceForm.value.currency_value || null,
			currency_id: this.productPriceForm.value.currency_id || null,
			type: this.productPriceForm.value.type || '',
		};

		this.formSubmit.emit(formData);
	}

	public onCancel(): void {
		this.formCancel.emit();
	}

	public resetForm(): void {
		this.productPriceForm.reset();
		this.formErrors.set({});
	}

	private markAllFieldsAsTouched(): void {
		Object.keys(this.productPriceForm.controls).forEach(key => {
			const control = this.productPriceForm.get(key);
			control?.markAsTouched();
		});
	}

	private getPartnerTitle(partnerValue: string): string {
		const partner = this.partners().find(p => p.value === partnerValue);
		return partner?.label || '';
	}

	// Геттеры для удобного доступа к полям формы
	public getFieldNames(): string[] {
		return Object.keys(this.formConfig);
	}

	public getFieldControl(fieldName: string) {
		return this.productPriceForm.get(fieldName);
	}

	public getDisplayValue(fieldName: string): string {
		const fieldConfig = this.getFieldConfig(fieldName);
		const controlValue = this.getFieldControl(fieldName)?.value;

		// Если значение пустое, возвращаем пустую строку для показа placeholder
		if (!controlValue && controlValue !== 0) {
			return '';
		}

		if (fieldConfig.datatype === 'constraint') {
			const option = this.getFieldOptions(fieldName).find(opt => opt.value === controlValue);
			return option ? option.label : '';
		}

		return String(controlValue);
	}

	public getPlaceholderText(fieldName: string): string {
		const fieldConfig = this.getFieldConfig(fieldName);
		return (
			fieldConfig.placeholder ||
			(fieldConfig.datatype === 'constraint' ? 'Выберите вариант' : 'Введите значение')
		);
	}

	// Методы для работы с полями
	public hasField(fieldName: string): boolean {
		return fieldName in this.formConfig;
	}
}
