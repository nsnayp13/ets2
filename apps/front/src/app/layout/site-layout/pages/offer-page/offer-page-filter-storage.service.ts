import { Injectable, inject } from '@angular/core';
import { LocalStorageService } from '../../../../core/services/local-storage.service';

const OFFER_PAGE_ONLY_IN_STOCK_KEY = 'offerPageOnlyInStock';

/**
 * Сохраняет и читает значение фильтра «только в наличии» для страницы предложений в localStorage.
 * OfferPage владеет состоянием и использует этот сервис для персистенции.
 */
@Injectable({
	providedIn: 'root',
})
export class OfferPageFilterStorageService {
	private readonly storage = inject(LocalStorageService);

	getOnlyInStock(): boolean {
		const value = this.storage.getItem<boolean | string>(OFFER_PAGE_ONLY_IN_STOCK_KEY);
		return value === true || value === 'true';
	}

	setOnlyInStock(value: boolean): void {
		this.storage.setItem(OFFER_PAGE_ONLY_IN_STOCK_KEY, value);
	}
}
