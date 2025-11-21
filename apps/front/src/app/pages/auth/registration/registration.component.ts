import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	FormsModule,
	ReactiveFormsModule,
	ValidationErrors,
	Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '../../../core/services/authentication.service';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import { inject } from '@angular/core';
import { ContactsStore } from '../../site/contacts/services/contacts.signal-store';
import { DepartmentOutput } from '@common/back-gql/graphql';
import { LoggerService } from '../../../core/services/logger.service';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { InputMaskModule } from 'primeng/inputmask';

@UntilDestroy()
@Component({
	selector: 'ets-registration',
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
export class RegistrationComponent implements OnInit {
	protected loginForm!: FormGroup<{
		login: FormControl<string | null>;
		department: FormControl<string | null>;
		countryCode: FormControl<string | null>;
		phone: FormControl<string | null>;
		privacyAgreement: FormControl<boolean | null>;
	}>;

	public loading = false;

	private contactsStore = inject(ContactsStore);

	public get departmentOptionsFromStore(): { name: string; code: number }[] {
		const deps = this.contactsStore.departments?.() ?? [];
		return deps.map((department: DepartmentOutput) => ({
			name: department.title ?? String(department.id),
			code: department.id,
		}));
	}

	public countryOptions: Array<{ label: string; code: string }> = [
		{ label: '+7', code: '+7' },
		{ label: '+375', code: '+375' },
	];

	public phoneMask = '(999) 999-99-99';

	public departmentOptions: { label: string; value: string }[] = [
		{ label: 'Выберите подразделение', value: '' },
		{ label: 'ЕТС', value: 'ets' },
		{ label: 'Партнер', value: 'partner' },
	];

	private readonly formBuilder = inject(FormBuilder);
	private readonly route = inject(ActivatedRoute);
	private readonly router = inject(Router);
	private readonly authenticationService = inject(AuthenticationService);
	private readonly logger = inject(LoggerService);

	public ngOnInit() {
		this.loginForm = new FormGroup({
			login: new FormControl<string>('', [Validators.required, Validators.email]),
			department: new FormControl<string | null>(null, [Validators.required]),
			countryCode: new FormControl<string>('+7', [Validators.required]),
			phone: new FormControl<string | null>(null, [
				Validators.required,
				this.phoneValidator.bind(this),
			]),
			privacyAgreement: new FormControl<boolean>(true, [Validators.requiredTrue]),
		});

		// Обновляем маску при изменении кода страны
		this.loginForm.controls.countryCode.valueChanges
			.pipe(untilDestroyed(this))
			.subscribe(code => {
				this.phoneMask = this.getPhoneMask(code || '+7');
				// Перевалидируем телефон при смене кода страны
				this.loginForm.controls.phone.updateValueAndValidity();
			});
	}

	private getPhoneMask(countryCode: string): string {
		switch (countryCode) {
			case '+7':
				return '(999) 999-99-99';
			case '+375':
				return '(99) 999-99-99';
			default:
				return '(999) 999-99-99';
		}
	}

	// Кастомный валидатор телефона
	private phoneValidator(control: FormControl<string | null>): ValidationErrors | null {
		if (!control.value) {
			return null; // required валидатор обработает это
		}
		// Убираем все нецифровые символы
		const digitsOnly = String(control.value).replace(/\D/g, '');

		// Получаем текущий код страны для определения требуемой длины
		const countryCode = this.loginForm?.controls.countryCode?.value || '+7';
		const expectedLength = countryCode === '+375' ? 9 : 10; // +375 требует 9 цифр, +7 требует 10

		// Проверяем длину
		if (digitsOnly.length !== expectedLength) {
			return { phoneInvalid: true };
		}
		return null;
	}

	public getControl(name: string) {
		return this.loginForm.get(name) as FormControl;
	}

	public onSubmit() {
		if (this.loginForm.invalid) {
			return;
		}

		this.loading = true;
		const email = this.loginForm.controls.login.value || '';
		const phoneRaw = this.loginForm.controls.phone.value || '';
		const countryCode = this.loginForm.controls.countryCode.value || '+7';
		const phone = this.formatPhoneWithCountryCode(phoneRaw, countryCode);
		const departmentId = Number(this.loginForm.controls.department.value) || 1;
		this.authenticationService
			.signup({ email, phone, departmentId })
			.pipe(untilDestroyed(this))
			.subscribe({
				next: () => {
					this.loading = false;
					// После регистрации — редирект на вход
					setTimeout(() => {
						this.router.navigateByUrl('/auth/sign-in');
					}, 0);
				},
				error: (err: unknown) => {
					this.loading = false;
					this.logger.error('Registration HTTP error', err);
					this.loginForm.setErrors({ unauthorized: 'Ошибка регистрации' });
				},
			});
	}

	// Форматирует телефон в формат "код страны(111) 111-11-11"
	private formatPhoneWithCountryCode(value: string, countryCode: string): string {
		// Убираем все нецифровые символы
		const digitsOnly = String(value).replace(/\D/g, '');

		// Если цифр меньше 10, возвращаем как есть
		if (digitsOnly.length < 10) {
			return `${countryCode}${value}`;
		}

		// Берем последние 10 цифр для форматирования
		const last10 = digitsOnly.slice(-10);
		const a = last10.slice(0, 3);
		const b = last10.slice(3, 6);
		const c = last10.slice(6, 8);
		const e = last10.slice(8, 10);

		return `${countryCode}(${a}) ${b}-${c}-${e}`;
	}

	// UI helpers for errors
	public getEmailError(): string {
		const c = this.loginForm.controls.login;
		if (c.hasError('required') && (c.touched || c.dirty)) return 'Введите email';
		if (c.hasError('email') && (c.touched || c.dirty)) return 'Некорректный email';
		return '';
	}

	public isEmailInvalid(): boolean {
		const c = this.loginForm.controls.login;
		return c.invalid && (c.touched || c.dirty);
	}

	public getPhoneError(): string {
		const c = this.loginForm.controls.phone;
		if (c.hasError('required') && (c.touched || c.dirty)) return 'Введите телефон';
		if ((c.hasError('phoneInvalid') || c.hasError('pattern')) && (c.touched || c.dirty))
			return 'Неверный формат телефона';
		return '';
	}

	public isPhoneInvalid(): boolean {
		const c = this.loginForm.controls.phone;
		return c.invalid && (c.touched || c.dirty);
	}

	public isDepartmentInvalid(): boolean {
		const c = this.loginForm.controls.department;
		return c.invalid && (c.touched || c.dirty);
	}

	public getDepartmentError(): string {
		const c = this.loginForm.controls.department;
		if (c.hasError('required') && (c.touched || c.dirty)) return 'Выберите подразделение';
		return '';
	}
}
