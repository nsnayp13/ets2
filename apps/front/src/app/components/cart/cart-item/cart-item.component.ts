import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BasketModel } from '@common/back-gql/graphql';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { SessionService } from '../../../core/services/session.service';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';
import { CartStore } from '../../../pages/site/cart-page/store/cart.store';

@Component({
	selector: 'ets-cart-item',
	standalone: true,
	imports: [CommonModule, CurrencyFormatPipe],
	templateUrl: './cart-item.component.html',
	styleUrl: './cart-item.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartItemComponent {
	@Input() item?: BasketModel;

	private localStorageSyncService = inject(LocalStorageSyncService);
	private sessionService = inject(SessionService);
	private cartStore = inject(CartStore);

	onSelect() {
		if (!this.item?.id) return;
		const basketId = Number(this.item.id);

		// 1) Сохраняем активную корзину (глобально и для аккаунта)
		// setBasketActiveId автоматически сохраняет в session_${sid} если есть sid,
		// или в сессию/сигнал если нет sid
		this.localStorageSyncService.setBasketActiveId(basketId);

		// 2) Загружаем содержимое активной корзины (запрос GET_BASKET)
		// Это второй запрос после baskets - получаем состав активной корзины
		this.cartStore.loadOffersByBasketId(basketId);
	}

	/**
	 * Проверяет, является ли текущая корзина активной
	 */
	isActiveBasket(): boolean {
		if (!this.item?.id) return false;

		const session = this.sessionService.getSession();
		const activeBasketId =
			session?.basketActiveId ?? this.localStorageSyncService.basketActiveId();
		return Number(this.item.id) === activeBasketId;
	}
}
