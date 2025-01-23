import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CardComponent } from '@app/shared/components/card/card.component';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '@app/core/services/authentication.service';
import { IconComponent } from '@app/shared/components/icon/icon.component';
import { HeadlineComponent } from '@app/shared/components/typography/headline/headline.component';
import { ButtonComponent } from '@app/shared/components/buttons/button/button.component';
import { InputComponent } from '@app/shared/components/inputs/input/input.component';
import { PasswordComponent } from '@app/shared/components/inputs/password/password.component';
import { LinkComponent } from '@app/shared/components/link/link.component';
import { CaptionComponent } from '@app/shared/components/typography/caption/caption.component';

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
		LinkComponent,
		CaptionComponent,
	],
	templateUrl: './sign-in.component.html',
	styleUrl: './sign-in.component.scss',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SignInComponent {
	protected loginForm!: FormGroup<{
		password: FormControl<string | null>;
		login: FormControl<string | null>;
	}>;

	public loading = false;

	public passwordVisible = false;
	public password?: string;

	public constructor(
		private readonly formBuilder: FormBuilder,
		private readonly route: ActivatedRoute,
		private readonly router: Router,
		private readonly authenticationService: AuthenticationService,
	) {}

	public ngOnInit() {
		this.loginForm = new FormGroup({
			login: new FormControl<string>('', [Validators.required]),
			password: new FormControl<string>('', Validators.required),
		});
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
					// const returnUrl = this.route.snapshot.queryParams || '/';

					setTimeout(() => {
						this.router.navigateByUrl('/');
					}, 0);
				},
				error: (err: unknown) => {
					this.loading = false;
					console.error('HTTP Error', err);
					this.loginForm.setErrors({ unauthorized: 'Неверный логин или пароль' });
				},
			});
	}
}
