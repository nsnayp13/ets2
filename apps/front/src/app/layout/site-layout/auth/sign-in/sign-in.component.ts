import { Component, OnInit, inject } from '@angular/core';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import {
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgIf } from '@angular/common';
import { IconComponent } from '@ui/components/icon/icon.component';
import { NoticeComponent } from '@ui/components/notice/notice.component';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { SiteLayoutAuthService } from '../site-layout-auth.service';

@UntilDestroy()
@Component({
	selector: 'ets-site-layout-sign-in',
	standalone: true,
	imports: [
		ReactiveFormsModule,
		IconComponent,
		RouterLink,
		NgIf,
		NoticeComponent,
		InputTextModule,
		PasswordModule,
		CardModule,
		ButtonModule,
		CheckboxModule,
	],
	templateUrl: './sign-in.component.html',
	styleUrl: './sign-in.component.css',
})
export class SiteLayoutSignInComponent implements OnInit {
	protected loginForm!: FormGroup<{
		password: FormControl<string | null>;
		login: FormControl<string | null>;
		privacyAgreement: FormControl<boolean | null>;
	}>;

	loading = false;

	private readonly route = inject(ActivatedRoute);
	private readonly authService = inject(SiteLayoutAuthService);

	ngOnInit() {
		this.loginForm = new FormGroup({
			login: new FormControl<string>('', [Validators.required, Validators.email]),
			password: new FormControl<string>('', [Validators.required, Validators.minLength(8)]),
			privacyAgreement: new FormControl<boolean>(true, [Validators.requiredTrue]),
		});
	}

	get login() {
		return this.loginForm.get('login');
	}

	get password() {
		return this.loginForm.get('password');
	}

	getControl(name: string) {
		return this.loginForm.get(name) as FormControl;
	}

	onSubmit() {
		if (this.loginForm.invalid) return;
		const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? undefined;
		this.loading = true;
		this.authService
			.login(
				this.loginForm.controls.login.value || '',
				this.loginForm.controls.password.value || '',
				returnUrl,
			)
			.pipe(untilDestroyed(this))
			.subscribe({
				next: () => {
					this.loading = false;
				},
				error: () => {
					this.loading = false;
					this.loginForm.setErrors({ unauthorized: 'Неверный логин или пароль' });
				},
			});
	}

	getErrorMessage(fieldName: string): string {
		const control = this.loginForm.get(fieldName);
		if (!control || !control.errors || (!control.dirty && !control.touched)) return '';
		if (control.errors['required']) {
			return fieldName === 'login' ? 'Email обязательное поле' : 'Пароль обязательное поле';
		}
		if (control.errors['email']) return 'Некорректный email';
		if (control.errors['minlength']) return 'Минимум 8 символов';
		return '';
	}

	isFieldInvalid(fieldName: string): boolean {
		const control = this.loginForm.get(fieldName);
		return !!(control && control.invalid && (control.dirty || control.touched));
	}
}
