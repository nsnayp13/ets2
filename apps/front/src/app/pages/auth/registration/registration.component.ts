import { Component, OnInit } from '@angular/core';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '../../../core/services/authentication.service';
import { untilDestroyed } from '@ngneat/until-destroy';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { CardComponent } from '@ui/components/card/card.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import { InputComponent } from '@ui/components/inputs/input/input.component';
import { SelectComponent } from '@ui/components/select/select.component';
import { PhoneInputComponent } from '@ui/components/inputs/phone-input/phone-input.component';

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
		SelectComponent,
		PhoneInputComponent,
	],
	templateUrl: './registration.component.html',
	styleUrl: './registration.component.scss',
})
export class RegistrationComponent implements OnInit {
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
