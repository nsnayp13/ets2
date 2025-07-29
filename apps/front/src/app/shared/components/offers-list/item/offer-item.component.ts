import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';
import { OfferCalculated } from '@common/back-gql/graphql';
import { CurrencyFormatDirective } from '../../../directives/currency-format.directive';
import { TagComponent } from '@ui/components/tag/tag.component';
import { BasketFacade } from '../../../facades/basket.facade';
import { LocalStorageSyncService } from '../../../../core/services/local-storage-sync.service';
import { LoggerService } from '../../../../core/services/logger.service';

@Component({
	selector: 'ets-offer-item',
	imports: [NgIf, CurrencyFormatDirective, TagComponent],
	templateUrl: './offer-item.component.html',
	styleUrl: './offer-item.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OfferItemComponent {
	@Input() offer!: OfferCalculated;
	@Input() isFirst = true;
	@Input() isListMode = false;
	@Input() isCartPage = false;

	constructor(
		private basketFacade: BasketFacade,
		private localStorageSyncService: LocalStorageSyncService,
		private logger: LoggerService,
	) {}

	/** Возвращает логотип бренда */
	public getBrandLogo(brand: string): string {
		const brandLogos: Record<string, string> = {
			ZF: 'logo-zf.svg',
			SACHS: 'logo-sachs.svg',
			LEMFORDER: 'logo-lemforder.svg',
			BOSCH: 'logo-bosch.svg',
			CONTINENTAL: 'logo-continental.svg',
		};
		return brandLogos[brand?.toUpperCase()] || 'mock.svg';
	}

	/** Парсит вес из строки в число */
	public parseWeight(weight: string | number | null | undefined): number {
		if (typeof weight === 'number') return weight;
		if (typeof weight === 'string') {
			const parsed = parseFloat(weight.replace(',', '.'));
			return isNaN(parsed) ? 0 : parsed;
		}
		return 0;
	}

	/**
	 * Добавление товара в активную корзину
	 */
	public addItemToActiveBasket(): void {
		const activeBasketId = this.localStorageSyncService.basketActiveId();

		if (!activeBasketId) {
			this.logger.warn('Нет активной корзины');
			return;
		}

		this.basketFacade
			.addItemToBasket({
				basketId: activeBasketId,
				offerId: Number(this.offer.id),
				hitId: 0, // или получать из offer если есть
				qty: 1, // или из input если есть
				price: this.offer.prices.price,
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info('Товар добавлен в активную корзину');
					}
				},
				error: error => {
					this.logger.error('Ошибка добавления товара:', error);
				},
			});
	}

	/**
	 * Удаление товара из корзины
	 */
	public removeItemFromBasket(): void {
		const activeBasketId = this.localStorageSyncService.basketActiveId();

		if (!activeBasketId) {
			this.logger.warn('Нет активной корзины');
			return;
		}

		this.basketFacade
			.removeItemFromBasket({
				basketId: activeBasketId,
				offerId: Number(this.offer.id),
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info('Товар удален из корзины:', this.offer.id);
					}
				},
				error: error => {
					this.logger.error('Ошибка удаления товара:', error);
				},
			});
	}
}
