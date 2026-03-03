import { Component, OnInit, inject } from '@angular/core';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import {
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { SiteLayoutAuthService } from '../site-layout-auth.service';

@UntilDestroy()
@Component({
	selector: 'ets-site-layout-forgot-password',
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
export class SiteLayoutForgotPasswordComponent implements OnInit {
	protected form!: FormGroup<{
		login: FormControl<string | null>;
		code: FormControl<string | null>;
	}>;

	loading = false;
	success = false;
	awaitingCode = false;
	codeError: string | null = null;

	private readonly router = inject(Router);
	private readonly authService = inject(SiteLayoutAuthService);

	ngOnInit() {
		this.form = new FormGroup({
			login: new FormControl<string>('', [Validators.required]),
			code: new FormControl<string | null>(''),
		});

		this.form.controls.code.valueChanges.pipe(untilDestroyed(this)).subscribe(() => {
			this.codeError = null;
			this.form.controls.code.setErrors(null);
		});
	}

	getControl(name: string) {
		return this.form.get(name) as FormControl;
	}

	getErrorMessage(fieldName: string): string {
		const control = this.form.get(fieldName);
		if (!control || !control.errors || (!control.dirty && !control.touched)) return '';
		if (fieldName === 'code' && this.codeError) return this.codeError;
		if (control.errors['required']) {
			return fieldName === 'login' ? 'Логин или Email обязательное поле' : 'Введите код';
		}
		if (control.errors['invalidCode']) return 'Неверный код подтверждения';
		return '';
	}

	isFieldInvalid(fieldName: string): boolean {
		const control = this.form.get(fieldName);
		return !!(control && control.invalid && (control.dirty || control.touched));
	}

	onSubmit() {
		if (this.form.invalid) return;
		this.loading = true;
		this.authService
			.requestPasswordChange(this.form.controls.login.value || '')
			.pipe(untilDestroyed(this))
			.subscribe({
				next: () => {
					this.success = true;
					this.awaitingCode = true;
					this.form.controls.code.addValidators([Validators.required]);
					this.form.controls.code.updateValueAndValidity();
					this.loading = false;
				},
				error: () => {
					this.loading = false;
					this.form.setErrors({ unauthorized: 'Ошибка восстановления пароля' });
				},
			});
	}

	onConfirmCode() {
		if (this.form.invalid) return;
		this.loading = true;
		this.authService
			.confirmPasswordChange(
				this.form.controls.login.value || '',
				this.form.controls.code.value || '',
			)
			.pipe(untilDestroyed(this))
			.subscribe({
				next: () => {
					this.loading = false;
					this.router.navigateByUrl('/layout/auth/sign-in');
				},
				error: (err: unknown) => {
					this.loading = false;
					let backendMsg: string | undefined;
					if (err instanceof HttpErrorResponse) {
						const payload = err.error as { message?: string } | string | null | undefined;
						backendMsg = typeof payload === 'string' ? payload : payload?.message;
					}
					this.codeError =
						Array.isArray(backendMsg) ? backendMsg.join(' ') : backendMsg || 'Неверный код подтверждения';
					this.form.controls.code.setErrors({ invalidCode: true });
					this.form.controls.code.markAsTouched();
				},
			});
	}
}
