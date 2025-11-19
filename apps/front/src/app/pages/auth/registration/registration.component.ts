import { Component, OnInit } from '@angular/core';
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
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { CardComponent } from '@ui/components/card/card.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import { InputComponent } from '@ui/components/inputs/input/input.component';
import { PhoneInputComponent } from '@ui/components/inputs/phone-input/phone-input.component';
import { Select } from 'primeng/select';
import { NgIf } from '@angular/common';
import { inject } from '@angular/core';
import { ContactsStore } from '../../site/contacts/services/contacts.signal-store';
import { DepartmentOutput } from '@common/back-gql/graphql';
import { LoggerService } from '../../../core/services/logger.service';
import { SelectPComponent } from '@ui/components/selects/select-p/select-p.component';

@UntilDestroy()
@Component({
	selector: 'ets-registration',
	standalone: true,
	imports: [
		ButtonComponent,
		CaptionComponent,
		CardComponent,
		HeadlineComponent,
		IconComponent,
		InputComponent,
		ReactiveFormsModule,
		RouterLink,
		FormsModule,
		Select,
		PhoneInputComponent,
		NgIf,
		SelectPComponent,
	],
	templateUrl: './registration.component.html',
	styleUrl: './registration.component.css',
})
export class RegistrationComponent implements OnInit {
	protected loginForm!: FormGroup<{
		login: FormControl<string | null>;
		department: FormControl<string | null>;
		phone: FormControl<string | null>;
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

	public masks: Array<{ label: string; value: string }> = [
		{ label: 'Россия', value: '+7 (999) 999-99-99' },
		{ label: 'Беларусь', value: '+375 (99) 999-99-99' },
		{ label: 'Казахстан', value: '+7 (999) 999-99-99' },
	];

	public selectedDepartment: { name: string; code: number } | null = null;
	public selectedMask: { label: string; value: string } | null = null;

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
			phone: new FormControl<string | null>(null, [
				Validators.required,
				this.phoneValidator.bind(this),
			]),
		});
		// Устанавливаем первую маску по умолчанию
		this.selectedMask = this.masks[0] || null;
	}

	// Кастомный валидатор телефона
	private phoneValidator(control: FormControl<string | null>): ValidationErrors | null {
		if (!control.value) {
			return null; // required валидатор обработает это
		}
		// Убираем все нецифровые символы
		const digitsOnly = String(control.value).replace(/\D/g, '');
		// Проверяем длину (7-15 цифр)
		if (digitsOnly.length < 7 || digitsOnly.length > 15) {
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
		const phone = this.formatPhoneWithCountryCode(phoneRaw);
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
	private formatPhoneWithCountryCode(value: string): string {
		// Убираем все нецифровые символы
		const digitsOnly = String(value).replace(/\D/g, '');

		// Получаем код страны из выбранной маски
		const countryCode = this.selectedMask
			? this.extractCountryCode(this.selectedMask.value)
			: '+7';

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

	// Извлекает код страны из маски (например, "+375 (99) 999-99-99" -> "+375")
	private extractCountryCode(maskValue: string): string {
		const match = maskValue.match(/^\+(\d+)/);
		return match ? `+${match[1]}` : '+7';
	}

	// UI helpers for errors
	public getEmailError(): string {
		const c = this.loginForm.controls.login;
		if (c.hasError('required') && (c.touched || c.dirty)) return 'Введите email';
		if (c.hasError('email') && (c.touched || c.dirty)) return 'Некорректный email';
		return '';
	}

	public getPhoneError(): string {
		const c = this.loginForm.controls.phone;
		if (c.hasError('required') && (c.touched || c.dirty)) return 'Введите телефон';
		if ((c.hasError('phoneInvalid') || c.hasError('pattern')) && (c.touched || c.dirty))
			return 'Неверный формат телефона';
		return '';
	}

	public isDepartmentInvalid(): boolean {
		const c = this.loginForm.controls.department;
		return c.invalid && (c.touched || c.dirty);
	}
}
