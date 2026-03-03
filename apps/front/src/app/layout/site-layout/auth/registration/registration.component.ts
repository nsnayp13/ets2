import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormControl,
	FormGroup,
	FormsModule,
	ReactiveFormsModule,
	ValidationErrors,
	Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { Apollo } from 'apollo-angular';
import { map, catchError, of } from 'rxjs';
import {
	GET_DEPARTMENTS_PUBLIC_QUERY,
	DepartmentsPublicResponse,
} from '@app/shared/graphql/departments/departments.query';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { InputMaskModule } from 'primeng/inputmask';
import { SiteLayoutAuthService } from '../site-layout-auth.service';

@UntilDestroy()
@Component({
	selector: 'ets-site-layout-registration',
	standalone: true,
	imports: [
		CommonModule,
		CaptionComponent,
		IconComponent,
		ReactiveFormsModule,
		RouterLink,
		FormsModule,
		InputTextModule,
		CardModule,
		ButtonModule,
		SelectModule,
		CheckboxModule,
		InputGroupModule,
		InputGroupAddonModule,
		InputMaskModule,
	],
	templateUrl: './registration.component.html',
	styleUrl: './registration.component.css',
})
export class SiteLayoutRegistrationComponent implements OnInit {
	protected form!: FormGroup<{
		login: FormControl<string | null>;
		department: FormControl<number | null>;
		countryCode: FormControl<string | null>;
		phone: FormControl<string | null>;
		privacyAgreement: FormControl<boolean | null>;
	}>;

	loading = false;
	departmentOptions: { id: number; title: string }[] = [];
	departmentsLoading = false;
	countryOptions = [
		{ label: '+7', code: '+7' },
		{ label: '+375', code: '+375' },
	];
	phoneMask = '(999) 999-99-99';

	private readonly router = inject(Router);
	private readonly authService = inject(SiteLayoutAuthService);
	private readonly apollo = inject(Apollo);

	ngOnInit() {
		this.loadDepartments();
		this.form = new FormGroup({
			login: new FormControl<string>('', [Validators.required, Validators.email]),
			department: new FormControl<number | null>(null, [Validators.required]),
			countryCode: new FormControl<string>('+7', [Validators.required]),
			phone: new FormControl<string | null>(null, [
				Validators.required,
				this.phoneValidator.bind(this),
			]),
			privacyAgreement: new FormControl<boolean>(true, [Validators.requiredTrue]),
		});

		this.form.controls.countryCode.valueChanges
			.pipe(untilDestroyed(this))
			.subscribe(code => {
				this.phoneMask = this.getPhoneMask(code || '+7');
				this.form.controls.phone.updateValueAndValidity();
			});
	}

	private loadDepartments(): void {
		this.departmentsLoading = true;
		this.apollo
			.query<DepartmentsPublicResponse>({ query: GET_DEPARTMENTS_PUBLIC_QUERY })
			.pipe(
				map(res => (res.data?.departmentsPublic ?? []).map(d => ({ id: d.id, title: d.title ?? '' }))),
				catchError(() => of([])),
			)
			.pipe(untilDestroyed(this))
			.subscribe(list => {
				this.departmentOptions = list;
				this.departmentsLoading = false;
			});
	}

	private getPhoneMask(countryCode: string): string {
		return countryCode === '+375' ? '(99) 999-99-99' : '(999) 999-99-99';
	}

	private phoneValidator(control: FormControl<string | null>): ValidationErrors | null {
		if (!control.value) return null;
		const digitsOnly = String(control.value).replace(/\D/g, '');
		const countryCode = this.form?.controls.countryCode?.value || '+7';
		const expectedLength = countryCode === '+375' ? 9 : 10;
		if (digitsOnly.length !== expectedLength) return { phoneInvalid: true };
		return null;
	}

	getControl(name: string) {
		return this.form.get(name) as FormControl;
	}

	onSubmit() {
		if (this.form.invalid) return;
		this.loading = true;
		const email = this.form.controls.login.value || '';
		const phoneRaw = this.form.controls.phone.value || '';
		const countryCode = this.form.controls.countryCode.value || '+7';
		const phone = this.formatPhoneWithCountryCode(phoneRaw, countryCode);
		const departmentId = Number(this.form.controls.department.value);

		this.authService
			.signup({ email, phone, departmentId })
			.pipe(untilDestroyed(this))
			.subscribe({
				next: () => {
					this.loading = false;
					this.router.navigateByUrl('/layout/auth/sign-in');
				},
				error: () => {
					this.loading = false;
					this.form.setErrors({ unauthorized: 'Ошибка регистрации' });
				},
			});
	}

	private formatPhoneWithCountryCode(value: string, countryCode: string): string {
		const digitsOnly = String(value).replace(/\D/g, '');
		if (digitsOnly.length < 10) return `${countryCode}${value}`;
		const last10 = digitsOnly.slice(-10);
		const a = last10.slice(0, 3);
		const b = last10.slice(3, 6);
		const c = last10.slice(6, 8);
		const e = last10.slice(8, 10);
		return `${countryCode}(${a}) ${b}-${c}-${e}`;
	}

	getEmailError(): string {
		const c = this.form.controls.login;
		if (c.hasError('required') && (c.touched || c.dirty)) return 'Введите email';
		if (c.hasError('email') && (c.touched || c.dirty)) return 'Некорректный email';
		return '';
	}

	isEmailInvalid(): boolean {
		return this.form.controls.login.invalid && (this.form.controls.login.touched || this.form.controls.login.dirty);
	}

	getPhoneError(): string {
		const c = this.form.controls.phone;
		if (c.hasError('required') && (c.touched || c.dirty)) return 'Введите телефон';
		if ((c.hasError('phoneInvalid') || c.hasError('pattern')) && (c.touched || c.dirty))
			return 'Неверный формат телефона';
		return '';
	}

	isPhoneInvalid(): boolean {
		return this.form.controls.phone.invalid && (this.form.controls.phone.touched || this.form.controls.phone.dirty);
	}

	isDepartmentInvalid(): boolean {
		return this.form.controls.department.invalid && (this.form.controls.department.touched || this.form.controls.department.dirty);
	}

	getDepartmentError(): string {
		const c = this.form.controls.department;
		if (c.hasError('required') && (c.touched || c.dirty)) return 'Выберите подразделение';
		return '';
	}
}
