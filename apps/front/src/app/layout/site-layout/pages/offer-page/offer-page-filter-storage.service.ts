import { Injectable, inject } from '@angular/core';
import { LocalStorageService } from '../../../../core/services/local-storage.service';
import { BRAND_FILTER_OPTIONS } from './offer-offers-panel/offer-offers-panel.component';

const OFFER_PAGE_ONLY_IN_STOCK_KEY = 'offerPageOnlyInStock';
const OFFER_PAGE_SELECTED_BRANDS_KEY = 'offerPageSelectedBrands';

/**
 * Сохраняет и читает значения фильтров страницы предложений в localStorage.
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

	/** Возвращает массив выбранных брендов (только из разрешённого списка). */
	getSelectedBrands(): string[] {
		const raw = this.storage.getItem<string[] | string>(OFFER_PAGE_SELECTED_BRANDS_KEY);
		if (!Array.isArray(raw)) return [];
		const allowed = new Set<string>(BRAND_FILTER_OPTIONS);
		return raw.filter((b: string) => allowed.has(b));
	}

	setSelectedBrands(brands: string[]): void {
		this.storage.setItem(OFFER_PAGE_SELECTED_BRANDS_KEY, brands);
	}
}
