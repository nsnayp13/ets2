import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { CardComponent } from '@ui/components/card/card.component';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '../../../core/services/authentication.service';
import { IconComponent } from '@ui/components/icon/icon.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { PasswordComponent } from '@ui/components/inputs/password/password.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { NgIf } from '@angular/common';
import { NoticeComponent } from '@ui/components/notice/notice.component';
import { InputComponent } from '@ui/components/inputs/input/input.component';
import { Notifications } from '../../../core/constants/notifications.constants';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { Theme } from '../../../shared/enums/theme.enum';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { LoggerService } from '../../../core/services/logger.service';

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
		InputComponent,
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
		private readonly notificationToastService: NotificationToastService,
		private localStorageSyncService: LocalStorageSyncService,
		private readonly logger: LoggerService,
	) {}

	public ngOnInit() {
		this.loginForm = new FormGroup({
			login: new FormControl<string>('', [Validators.required, Validators.email]),
			password: new FormControl<string>('', [Validators.required, Validators.minLength(8)]),
		});

		this.loginForm.valueChanges.pipe(untilDestroyed(this)).subscribe(() => {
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

					this.notificationToastService.addToast(
						Notifications.OK_NOTIFICATION_TEXT || 'ОК',
						'ok',
					);

					this.localStorageSyncService.setTheme(Theme.base);
					this.localStorageSyncService.syncUserEmailFromStorage(); // Обновление почты c ls
				},
				error: (err: unknown) => {
					this.loading = false;
					this.logger.error('HTTP Error', err);
					this.loginForm.setErrors({ unauthorized: 'Неверный логин или пароль' });
				},
			});
	}

	onFocusLogin(_e: MouseEvent) {
		this.isFocusedEmail = true;
	}

	onFocusPassword(_e: MouseEvent) {
		this.isFocusedPassword = true;
	}

	// Клик вне input
	onBlur(_e: MouseEvent) {
		// this.isFocusedEmail = false;
		// this.isFocusedPassword = false;
	}

	checkErrors(fieldName?: string) {
		if (!fieldName || fieldName === 'email') this.hasErrorEmail = false;
		if (!fieldName || fieldName === 'password') this.hasErrorPassword = false;

		if (fieldName) {
			const control = this.loginForm.get(fieldName);
			if (control && (control.dirty || control.touched) && control.errors) {
				if (fieldName === 'login') this.hasErrorEmail = true;
				if (fieldName === 'password') this.hasErrorPassword = true;
			}
		} else {
			for (const [field, control] of Object.entries(this.loginForm.controls)) {
				if ((control.dirty || control.touched) && control.errors) {
					if (field === 'login') this.hasErrorEmail = true;
					if (field === 'password') this.hasErrorPassword = true;
				}
			}
		}
	}
}
