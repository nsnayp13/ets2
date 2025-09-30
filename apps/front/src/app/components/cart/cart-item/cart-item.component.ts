import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BasketModel } from '@common/back-gql/graphql';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { SessionService } from '../../../core/services/session.service';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
	selector: 'ets-cart-item',
	imports: [CommonModule, CurrencyFormatPipe],
	templateUrl: './cart-item.component.html',
	styleUrl: './cart-item.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartItemComponent {
	@Input() item?: BasketModel;

	private localStorageSyncService = inject(LocalStorageSyncService);
	private sessionService = inject(SessionService);

	onSelect() {
		if (!this.item?.id) return;
		const basketId = Number(this.item.id);

		// 1) Сохраняем активную корзину (глобально и для аккаунта)
		this.localStorageSyncService.setBasketActiveId(basketId);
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
