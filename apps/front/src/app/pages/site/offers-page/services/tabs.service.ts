import { Injectable } from '@angular/core';
import { OfferCalculated, ProductOffer } from '@common/back-gql/graphql';

export interface TabData {
	title: string;
	content?: string;
	offers?: OfferCalculated[];
	counter?: number;
	mainImage?: { src: string; description: string };
	gallery?: string[];
	kits?: Array<{ title: string; content: string }>;
	kitsList?: Array<{ icon: string; text: string }>;
}

@Injectable({ providedIn: 'root' })
export class TabsService {
	// Service for managing tab data
	public extractOffers(productOffer: ProductOffer | null | undefined): OfferCalculated[] {
		if (!productOffer?.offers) {
			return [];
		}
		return productOffer.offers;
	}

	public buildMainImage(
		productOffer: ProductOffer | null | undefined,
	): { src: string; description: string } | undefined {
		const img = productOffer?.images?.[0];
		if (!img) return undefined;
		const brand = productOffer?.product?.brand || '';
		const name = productOffer?.product?.name || '';
		return { src: img.path, description: `${brand} ${name}`.trim() };
	}

	public buildGallery(productOffer: ProductOffer | null | undefined): string[] {
		return productOffer?.images?.map(i => i.path) || [];
	}

	/**
	 * Возвращает новый tabsData на основе текущего массива и данных productOffer
	 * Компонент сам решает, какую вкладку обновлять (ожидается вкладка с title === 'Предложения').
	 */
	public updateTabsData(tabs: TabData[], productOffer: ProductOffer): TabData[] {
		const offers = this.extractOffers(productOffer);
		const mainImage = this.buildMainImage(productOffer);
		const gallery = this.buildGallery(productOffer);
		return (tabs || []).map(tab => {
			if (tab?.title === 'Предложения') {
				return {
					...tab,
					offers,
					counter: offers.length,
					mainImage: mainImage ?? tab.mainImage,
					gallery: gallery.length ? gallery : tab.gallery,
				};
			}
			return tab;
		});
	}
}
