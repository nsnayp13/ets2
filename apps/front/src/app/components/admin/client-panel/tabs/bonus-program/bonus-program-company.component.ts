// import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import {
// 	FormArray,
// 	FormBuilder,
// 	FormGroup,
// 	ReactiveFormsModule,
// 	Validators,
// 	AbstractControl,
// } from '@angular/forms';
// import { ButtonModule } from 'primeng/button';
// import { SelectModule } from 'primeng/select';
// import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
// import { BrandLookupComponent } from '../level_prices/brand-lookup/brand-lookup.component';

// @Component({
// 	selector: 'ets-bonus-program-company',
// 	standalone: true,
// 	imports: [
// 		CommonModule,
// 		ReactiveFormsModule,
// 		ButtonModule,
// 		SelectModule,
// 		ControlWrapComponent,
// 		BrandLookupComponent,
// 	],
// 	templateUrl: './bonus-program-company.component.html',
// 	styleUrls: ['./bonus-program-company.component.css'],
// 	changeDetection: ChangeDetectionStrategy.OnPush,
// })
// export class BonusProgramCompanyComponent {
// 	private readonly fb = new FormBuilder();

// 	@Input() companyId: number | null = null;

// 	form: FormGroup = this.fb.group({
// 		programEnabled: [false],
// 		generalRewards: this.fb.array<FormGroup>([]),
// 	});

// 	// Список опций процентов (1%, 1.5%, 2% и т.п.)
// 	percentOptions = [
// 		{ label: '0.5%', value: 0.5 },
// 		{ label: '1%', value: 1 },
// 		{ label: '1.5%', value: 1.5 },
// 		{ label: '2%', value: 2 },
// 		{ label: '3%', value: 3 },
// 	];

// 	get generalRewardsArray(): FormArray {
// 		return this.form.get('generalRewards') as FormArray;
// 	}

// 	isProgramEnabled(): boolean {
// 		return !!this.form.get('programEnabled')?.value;
// 	}

// 	constructor() {
// 		// Стартовая строка настроек по бренду
// 		this.addGeneralRewardRow();
// 	}

// 	addGeneralRewardRow(): void {
// 		const group = this.fb.group({
// 			id: [null],
// 			brandId: [null, Validators.required],
// 			percent: [1, Validators.required],
// 		});
// 		this.generalRewardsArray.push(group);
// 	}

// 	removeGeneralRewardRow(index: number): void {
// 		if (index >= 0 && index < this.generalRewardsArray.length) {
// 			this.generalRewardsArray.removeAt(index);
// 		}
// 	}

// 	hasGeneralRows(): boolean {
// 		return this.generalRewardsArray.length > 0;
// 	}

// 	onSave(): void {
// 		if (this.form.invalid) {
// 			this.form.markAllAsTouched();
// 			return;
// 		}

// 		// TODO: привязать к бекенду по companyId
// 		// eslint-disable-next-line no-console
// 		console.log('Bonus program company save', {
// 			companyId: this.companyId,
// 			value: this.form.value,
// 		});
// 	}

// 	getFieldErrors(
// 		formGroup: AbstractControl | null,
// 		fieldName: string,
// 	): { message: string } | null {
// 		if (!formGroup || !(formGroup instanceof FormGroup)) {
// 			return null;
// 		}
// 		const control = formGroup.get(fieldName);
// 		if (!control || !control.errors || (!control.touched && !control.dirty)) {
// 			return null;
// 		}
// 		if (control.hasError('required')) {
// 			return { message: 'Обязательное поле' };
// 		}
// 		return { message: 'Неверное значение' };
// 	}

// 	isControlInvalid(formGroup: AbstractControl | null, fieldName: string): boolean {
// 		if (!formGroup || !(formGroup instanceof FormGroup)) {
// 			return false;
// 		}
// 		const control = formGroup.get(fieldName);
// 		return !!(control && control.invalid && (control.touched || control.dirty));
// 	}
// }
