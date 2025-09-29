import { Injectable } from '@angular/core';
import { AuthenticationService } from '../../../core/services/authentication.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { Theme } from '../../../shared/enums/theme.enum';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { LoggerService } from '../../../core/services/logger.service';
import { Apollo } from 'apollo-angular';
import { GET_BASKETS } from '../../../components/cart/baskets.query';
import { BasketModel } from '@common/back-gql/graphql';
import { take, Observable } from 'rxjs';
import { CartStore } from '../../site/cart-page/store/cart.store';
import { Notifications } from '../../../core/constants/notifications.constants';
import { Router } from '@angular/router';
import { SessionService } from '../../../core/services/session.service';

@Injectable({ providedIn: 'root' })
export class SignInFacade {
	constructor(
		private readonly authenticationService: AuthenticationService,
		private readonly notificationToastService: NotificationToastService,
		private readonly localStorageSyncService: LocalStorageSyncService,
		private readonly logger: LoggerService,
		private readonly apollo: Apollo,
		private readonly cartStore: CartStore,
		private readonly router: Router,
		private readonly sessionService: SessionService,
	) {}

	login(email: string, password: string): Observable<void> {
		return new Observable<void>(observer => {
			this.authenticationService
				.login(email, password)
				.pipe(take(1))
				.subscribe({
					next: () => {
						this.router.navigateByUrl('/');
						this.notificationToastService.addToast(
							Notifications.OK_NOTIFICATION_TEXT || 'ОК',
							'ok',
						);
						this.localStorageSyncService.setTheme(Theme.base);
						this.localStorageSyncService.syncUserEmailFromStorage();
						// --- Установка basketActiveId после логина (пер-сессия) ---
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
										// Ставим активную корзину в сигнал (локально для вкладки)
										this.localStorageSyncService.setBasketActiveId(firstId);
										// Обновляем basketActiveId в текущей сессии (sid)
										this.sessionService.updateCurrentUserBasketActiveId(
											firstId,
										);
										// --- Получаем сумму для первой корзины ---
										this.cartStore.loadOffersByBasketId(firstId);
									}
									observer.next();
									observer.complete();
								},
								error: err => {
									this.logger.error('Ошибка при получении корзин', err);
									observer.error(err);
								},
							});
					},
					error: (err: unknown) => {
						this.logger.error('HTTP Error', err);
						observer.error(err);
					},
				});
		});
	}
}
