import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject } from '@angular/core';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IconComponent } from '@ui/components/icon/icon.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { NgIf } from '@angular/common';
import { NoticeComponent } from '@ui/components/notice/notice.component';
import { SignInFacade } from './sign-in.facade';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';

@UntilDestroy()
@Component({
	selector: 'ets-sign-in',
	standalone: true,
	imports: [
		ReactiveFormsModule,
		IconComponent,
		RouterLink,
		CaptionComponent,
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
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SignInComponent implements OnInit {
	protected loginForm!: FormGroup<{
		password: FormControl<string | null>;
		login: FormControl<string | null>;
		privacyAgreement: FormControl<boolean | null>;
	}>;

	public authChecked = false;
	public loading = false;

	private readonly formBuilder = inject(FormBuilder);
	private readonly route = inject(ActivatedRoute);
	private readonly router = inject(Router);
	private readonly signInFacade = inject(SignInFacade);

	public ngOnInit() {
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

	public getControl(name: string) {
		return this.loginForm.get(name) as FormControl;
	}

	public onSubmit() {
		if (this.loginForm.invalid) {
			return;
		}
		this.loading = true;
		this.signInFacade
			.login(
				this.loginForm.controls.login.value || '',
				this.loginForm.controls.password.value || '',
			)
			.pipe(untilDestroyed(this))
			.subscribe({
				next: () => {
					this.authChecked = true;
					this.loading = false;
				},
				error: (_err: unknown) => {
					this.loading = false;
					this.loginForm.setErrors({ unauthorized: 'Неверный логин или пароль' });
				},
			});
	}

	public getErrorMessage(fieldName: string): string {
		const control = this.loginForm.get(fieldName);
		if (!control || !control.errors || (!control.dirty && !control.touched)) {
			return '';
		}

		if (control.errors['required']) {
			return fieldName === 'login' ? 'Email обязательное поле' : 'Пароль обязательное поле';
		}

		if (control.errors['email']) {
			return 'Некорректный email';
		}

		if (control.errors['minlength']) {
			return 'Минимум 8 символов';
		}

		return '';
	}

	public isFieldInvalid(fieldName: string): boolean {
		const control = this.loginForm.get(fieldName);
		return !!(control && control.invalid && (control.dirty || control.touched));
	}
}
