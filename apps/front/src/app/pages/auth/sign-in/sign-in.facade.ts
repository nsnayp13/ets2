import { Injectable, inject } from '@angular/core';
import { AuthenticationService } from '../../../core/services/authentication.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { Theme } from '../../../shared/enums/theme.enum';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { LoggerService } from '../../../core/services/logger.service';
import { Apollo } from 'apollo-angular';
import { GET_BASKETS } from '../../../components/cart/baskets.query';
import { BasketModel } from '@common/back-gql/graphql';
import { take, Observable } from 'rxjs';
import { Notifications } from '../../../core/constants/notifications.constants';
import { Router } from '@angular/router';
import { AccountSignalStore } from '../../../shared/signal-store/account.signal-store';
import { BasketStore } from '../../../shared/store/basket-store.store';
import { AuthStore } from '../../../layout/stores/auth.store';

@Injectable({ providedIn: 'root' })
export class SignInFacade {
	private accountStore = inject(AccountSignalStore);
	private authStore = inject(AuthStore);
	private authenticationService = inject(AuthenticationService);
	private notificationToastService = inject(NotificationToastService);
	private localStorageSyncService = inject(LocalStorageSyncService);
	private logger = inject(LoggerService);
	private apollo = inject(Apollo);
	private router = inject(Router);
	private basketStore = inject(BasketStore);

	/**
	 * @param returnUrl — URL для редиректа после входа (например из queryParams страницы входа).
	 * Должен быть относительным путём (начинаться с /), иначе игнорируется (защита от open redirect).
	 */
	login(email: string, password: string, returnUrl?: string | null): Observable<void> {
		return new Observable<void>(observer => {
			this.authenticationService
				.login(email, password)
				.pipe(take(1))
				.subscribe({
					next: () => {
						// Чтобы guard при переходе на returnUrl подхватил новый токен и загрузил профиль
						this.authStore.reinitAfterLogin();
						// returnUrl только если был редирект с защищённой страницы; иначе — главная layout
						const safeUrl =
							returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')
								? returnUrl
								: '/layout/main';
						this.router.navigateByUrl(safeUrl);
						this.notificationToastService.addToast(
							Notifications.OK_NOTIFICATION_TEXT || 'ОК',
							'ok',
						);
						this.localStorageSyncService.setTheme(Theme.base);
						// Email теперь берется из UserSignalStore автоматически через computed signal
						// --- Установка basketActiveId после логина (пер-сессия) ---
						// Ждем установки accountDetail перед загрузкой корзин
						const waitForAccountDetail = (attempt = 0) => {
							const accountDetail = this.accountStore.accountDetail();
							if (!accountDetail) {
								if (attempt < 80) {
									setTimeout(() => waitForAccountDetail(attempt + 1), 50);
								} else {
									this.logger.warn(
										'Не удалось дождаться accountDetail при логине',
									);
									observer.next();
									observer.complete();
								}
								return;
							}

							// accountDetail установлен - загружаем корзины
							this.apollo
								.watchQuery<{ baskets: BasketModel[] }>({
									query: GET_BASKETS,
									fetchPolicy: 'network-only',
								})
								.valueChanges.pipe(take(1))
								.subscribe({
									next: ({ data }) => {
										const baskets = data?.baskets || [];
										if (baskets.length > 0) {
											const firstId = Number(baskets[0].id);
											this.basketStore.setBasketActiveId(firstId);
										}
										observer.next();
										observer.complete();
									},
									error: err => {
										this.logger.error('Ошибка при получении корзин', err);
										observer.error(err);
									},
								});
						};

						waitForAccountDetail();
					},
					error: (err: unknown) => {
						this.logger.error('HTTP Error', err);
						observer.error(err);
					},
				});
		});
	}
}
