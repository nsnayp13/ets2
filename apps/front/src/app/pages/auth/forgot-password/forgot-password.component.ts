import { Component, OnInit, inject } from '@angular/core';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '../../../core/services/authentication.service';
import { LoggerService } from '../../../core/services/logger.service';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';

@UntilDestroy()
@Component({
	selector: 'ets-forgot-password',
	standalone: true,
	imports: [
		CaptionComponent,
		IconComponent,
		ReactiveFormsModule,
		RouterLink,
		NgIf,
		InputTextModule,
		CardModule,
		ButtonModule,
	],
	templateUrl: './forgot-password.component.html',
	styleUrl: './forgot-password.component.css',
})
export class ForgotPasswordComponent implements OnInit {
	protected loginForm!: FormGroup<{
		login: FormControl<string | null>;
		code: FormControl<string | null>;
	}>;

	public loading = false;

	public success = false;
	public awaitingCode = false;
	public codeError: string | null = null;

	private readonly formBuilder = inject(FormBuilder);
	private readonly route = inject(ActivatedRoute);
	private readonly router = inject(Router);
	private readonly authenticationService = inject(AuthenticationService);
	private readonly logger = inject(LoggerService);

	public ngOnInit() {
		this.loginForm = new FormGroup({
			login: new FormControl<string>('', [Validators.required]),
			code: new FormControl<string | null>(''),
		});

		// Сбрасываем текст ошибки при изменении кода
		this.loginForm.controls.code.valueChanges.pipe(untilDestroyed(this)).subscribe(() => {
			this.codeError = null;
			this.loginForm.controls.code.setErrors(null);
		});
	}

	public getControl(name: string) {
		return this.loginForm.get(name) as FormControl;
	}

	public getErrorMessage(fieldName: string): string {
		const control = this.loginForm.get(fieldName);
		if (!control || !control.errors || (!control.dirty && !control.touched)) {
			return '';
		}

		if (fieldName === 'code' && this.codeError) {
			return this.codeError;
		}

		if (control.errors['required']) {
			return fieldName === 'login' ? 'Логин или Email обязательное поле' : 'Введите код';
		}

		if (control.errors['invalidCode']) {
			return 'Неверный код подтверждения';
		}

		return '';
	}

	public isFieldInvalid(fieldName: string): boolean {
		const control = this.loginForm.get(fieldName);
		return !!(control && control.invalid && (control.dirty || control.touched));
	}

	public onSubmit() {
		if (this.loginForm.invalid) {
			return;
		}

		this.loading = true;
		this.authenticationService
			.requestPasswordChange(this.loginForm.controls.login.value || '')
			.pipe(untilDestroyed(this))
			.subscribe({
				next: () => {
					this.success = true;
					this.awaitingCode = true;
					this.loginForm.controls.code.addValidators([Validators.required]);
					this.loginForm.controls.code.updateValueAndValidity();
					this.loading = false;
				},
				error: (err: unknown) => {
					this.loading = false;
					this.logger.error('ForgotPassword requestPasswordChange error', err);
					this.loginForm.setErrors({ unauthorized: 'Ошибка восстановления пароля' });
				},
			});
	}

	public onConfirmCode() {
		if (this.loginForm.invalid) {
			return;
		}

		this.loading = true;
		this.authenticationService
			.confirmPasswordChange(
				this.loginForm.controls.login.value || '',
				this.loginForm.controls.code.value || '',
			)
			.pipe(untilDestroyed(this))
			.subscribe({
				next: () => {
					this.loading = false;
					// Пароль выслан на почту — перенаправляем на страницу входа
					setTimeout(() => {
						this.router.navigateByUrl('/auth/sign-in');
					}, 0);
				},
				error: (err: unknown) => {
					this.loading = false;
					this.logger.error('ForgotPassword confirmPasswordChange error', err);
					let backendMsg: string | undefined;
					if (err instanceof HttpErrorResponse) {
						const payload = err.error as
							| { message?: string }
							| string
							| null
							| undefined;
						backendMsg = typeof payload === 'string' ? payload : payload?.message;
					}
					this.codeError = Array.isArray(backendMsg)
						? backendMsg.join(' ')
						: backendMsg || 'Неверный код подтверждения';
					this.loginForm.controls.code.setErrors({ invalidCode: true });
					this.loginForm.controls.code.markAsTouched();
				},
			});
	}
}
