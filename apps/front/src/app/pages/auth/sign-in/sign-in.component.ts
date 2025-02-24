import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { CardComponent } from '@app/shared/components/card/card.component';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '@app/core/services/authentication.service';
import { IconComponent } from '@app/shared/components/icon/icon.component';
import { HeadlineComponent } from '@app/shared/components/typography/headline/headline.component';
import { ButtonComponent } from '@app/shared/components/buttons/button/button.component';
import { InputComponent } from '@app/shared/components/inputs/input/input.component';
import { PasswordComponent } from '@app/shared/components/inputs/password/password.component';
import { CaptionComponent } from '@app/shared/components/typography/caption/caption.component';
import { NgIf } from '@angular/common';
import { NoticeComponent } from '@app/shared/components/notice/notice.component';

@UntilDestroy()
@Component({
	selector: 'ets-sign-in',
	standalone: true,
	imports: [
		CardComponent,
		ReactiveFormsModule,
		IconComponent,
		HeadlineComponent,
		ButtonComponent,
		InputComponent,
		PasswordComponent,
		RouterLink,
		CaptionComponent,
		NgIf,
		NoticeComponent,
	],
	templateUrl: './sign-in.component.html',
	styleUrl: './sign-in.component.scss',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SignInComponent implements OnInit {
	protected loginForm!: FormGroup<{
		password: FormControl<string | null>;
		login: FormControl<string | null>;
	}>;

	public authChecked = false;
	public loading = false;
	public isFocusedEmail = false;
	public isFocusedPassword = false;
	public hasErrorEmail = false;
	public hasErrorPassword = false;

	public constructor(
		private readonly formBuilder: FormBuilder,
		private readonly route: ActivatedRoute,
		private readonly router: Router,
		private readonly authenticationService: AuthenticationService,
	) {}

	public ngOnInit() {
		this.loginForm = new FormGroup({
			login: new FormControl<string>('', [Validators.required, Validators.email]),
			password: new FormControl<string>('', [Validators.required, Validators.minLength(8)]),
		});

		this.loginForm.valueChanges.pipe(untilDestroyed(this)).subscribe(value => {
			this.checkErrors();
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
		this.authenticationService
			.login(
				this.loginForm.controls.login.value || '',
				this.loginForm.controls.password.value || '',
			)
			.pipe(untilDestroyed(this))
			.subscribe({
				next: () => {
					this.authChecked = true;
					this.router.navigateByUrl('/');
				},
				error: (err: unknown) => {
					this.loading = false;
					console.error('HTTP Error', err);
					this.loginForm.setErrors({ unauthorized: 'Неверный логин или пароль' });
				},
			});
	}

	onFocusLogin(e: any) {
		this.isFocusedEmail = true;
	}

	onFocusPassword(e: any) {
		this.isFocusedPassword = true;
	}

	// Клик вне input
	onBlur(e: any) {
		// this.isFocusedEmail = false;
		// this.isFocusedPassword = false;
	}

	checkErrors(fieldName?: string) {
		if (!fieldName || fieldName === 'email') this.hasErrorEmail = false;
		if (!fieldName || fieldName === 'password') this.hasErrorPassword = false;

		if (fieldName) {
			const control = this.loginForm.get(fieldName);
			if (control && (control.dirty || control.touched) && control.errors) {
				console.log(`Ошибки в поле ${fieldName}:`, control.errors);

				if (fieldName === 'login') this.hasErrorEmail = true;
				if (fieldName === 'password') this.hasErrorPassword = true;
			}
		} else {
			for (const [field, control] of Object.entries(this.loginForm.controls)) {
				if ((control.dirty || control.touched) && control.errors) {
					console.log(`Ошибки в поле ${field}:`, control.errors);

					if (field === 'login') this.hasErrorEmail = true;
					if (field === 'password') this.hasErrorPassword = true;
				}
			}
		}
	}
}
