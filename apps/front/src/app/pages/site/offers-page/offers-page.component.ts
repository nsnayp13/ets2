import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TabsComponent } from '@ui/components/tabs/tabs.component';
import { OffersListComponent } from '../../../shared/components/offers-list/offers-list.component';
import { OffersLeftPanelComponent } from './offers-left-panel/offers-left-panel.component';
import { CustomScrollComponent } from '@ui/components/custom-scroll/custom-scroll.component';
import { OffersService } from './offers.service';
import { ProductOffer, OfferCalculated } from '@common/back-gql/graphql';
import { Observable } from 'rxjs';
import {
	LocalStorageSyncService,
	ProductOfferData,
} from '../../../core/services/local-storage-sync.service';
import { LoggerService } from '../../../core/services/logger.service';
import { signal, effect, computed } from '@angular/core';

interface TabData {
	title: string;
	content: string;
	mainImage?: {
		src: string;
		description: string;
	};
	gallery?: string[];
	kits?: Array<{ title: string; content: string }>;
	kitsList?: Array<{ icon: string; text: string }>;
	offers?: OfferCalculated[];
	counter?: number;
}

interface TabChangeEvent {
	previousTab: TabData;
	newTab: TabData;
	previousIndex: number;
	newIndex: number;
	event: Event;
}

// Удаляем локальный интерфейс, используем из LocalStorageSyncService

@Component({
	selector: 'ets-offers-page',
	imports: [
		CommonModule,
		FormsModule,
		TabsComponent,
		OffersListComponent,
		OffersLeftPanelComponent,
		CustomScrollComponent,
	],
	templateUrl: './offers-page.component.html',
	styleUrl: './offers-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OffersPageComponent {
	constructor(
		private offersService: OffersService,
		private localStorageSyncService: LocalStorageSyncService,
		private logger: LoggerService,
	) {
		// Единый эффект для отслеживания изменений productOffer и basketId
		effect(() => {
			const productOfferData = this.localStorageSyncService.getProductOffer()();
			const activeBasketId = this.localStorageSyncService.basketActiveId();

			if (productOfferData && productOfferData.productId && productOfferData.hitId) {
				this.productOfferData.set(productOfferData);

				// Используем basketId из productOfferData или активный basketId
				const basketId = productOfferData.basketId || activeBasketId;

				if (basketId && basketId.toString().trim() !== '') {
					this.loadProductData(
						productOfferData.productId.toString(),
						productOfferData.hitId.toString(),
						basketId.toString(),
					);
				} else {
					this.productOffer$ = null;
				}
			} else {
				this.productOfferData.set(null);
				this.productOffer$ = null;
				// Сбрасываем параметры последнего запроса при очистке данных
				this.lastRequestParams = null;
			}
		});
	}

	// Данные о товаре
	public productOffer$: Observable<ProductOffer> | null = null;
	public error: string | null = null;

	// Реактивные данные из localStorage
	public productOfferData = signal<ProductOfferData | null>(null);

	// Для предотвращения дублирования запросов
	private lastRequestParams: { productId: string; hitId: string; basketId: string } | null = null;

	// Сигнал для хранения текущих предложений
	public currentOffersData = signal<OfferCalculated[]>([]);

	public tabsData: TabData[] = [
		{
			title: 'Предложения',
			content: 'Демо-контент для вкладки "Предложения".',
			mainImage: {
				src: 'https://via.placeholder.com/300x200?text=Main+Image',
				description: '1316202025 ZF Вал первичный 57 Т.',
			},
			gallery: [
				'https://via.placeholder.com/60x60?text=1',
				'https://via.placeholder.com/60x60?text=2',
				'https://via.placeholder.com/60x60?text=3',
				'https://via.placeholder.com/60x60?text=4',
				'https://via.placeholder.com/60x60?text=5',
				'https://via.placeholder.com/60x60?text=6',
				'https://via.placeholder.com/60x60?text=7',
				'https://via.placeholder.com/60x60?text=8',
			],
			kits: [
				{ title: 'ZF 1316202025 Вал первичный 57 Т.', content: 'группа аналогов 1' },
				{ title: 'Комплект 2', content: 'Описание комплекта 2' },
				{ title: 'Комплект 3', content: 'Описание комплекта 3' },
				{ title: 'Комплект 4', content: 'Описание комплекта 4' },
				{ title: 'Комплект 5', content: 'Описание комплекта 5' },
				{ title: 'Комплект 6', content: 'Описание комплекта 6' },
			],
			kitsList: [
				{ icon: 'green', text: 'ZF 1316202025 Вал первичный 57 Т.' },
				{ icon: 'green', text: 'Комплект 2' },
				{ icon: 'green', text: 'Комплект 3' },
				{ icon: 'green', text: 'Комплект 4' },
				{ icon: 'green', text: 'Комплект 5' },
				{ icon: 'green', text: 'Комплект 6' },
			],
			offers: [],
		},
		{
			title: 'Каталоги',
			content: 'Демо-контент для вкладки "Каталоги".',
		},
		{
			title: 'Тех.инфо',
			content: 'Демо-контент для вкладки "Тех.инфо".',
		},
		{
			title: 'Спрос',
			content: 'Демо-контент для вкладки "Спрос".',
		},
		{
			title: 'Дополнительный таб 1',
			content: 'Демо-контент для дополнительного таба 1.',
		},
		{
			title: 'Дополнительный таб 2',
			content: 'Демо-контент для дополнительного таба 2.',
		},
	];

	showLeftPanelMobile = false;

	/** Переключает состояние левой панели на мобильной версии */
	public toggleLeftPanelMobile(): void {
		this.showLeftPanelMobile = !this.showLeftPanelMobile;
	}

	/** Обработчик смены таба */
	public onTabChange(_event: TabChangeEvent): void {
		// Обработка смены таба
	}

	/**
	 * Загружает данные для конкретного товара по productId, hitId и basketId
	 */
	private loadProductData(productId: string, hitId: string, basketId: string): void {
		// Проверяем валидность параметров
		if (!basketId || basketId.trim() === '') {
			return;
		}

		// Проверяем, не дублируем ли мы запрос
		const currentParams = { productId, hitId, basketId };
		if (
			this.lastRequestParams &&
			this.lastRequestParams.productId === productId &&
			this.lastRequestParams.hitId === hitId &&
			this.lastRequestParams.basketId === basketId
		) {
			return;
		}

		this.lastRequestParams = currentParams;

		// Загружаем данные через GraphQL
		this.productOffer$ = this.offersService.getProductOfferList(productId, hitId, basketId);

		// Подписываемся на ошибки
		this.productOffer$.subscribe({
			next: data => {
				this.error = null;

				// Обновляем данные в сигнале
				this.updateTabsWithRealData(data);
			},
			error: error => {
				this.error = error.message || 'Ошибка загрузки данных товара';
				this.productOffer$ = null;
				this.logger.error('Error loading product data:', error);
			},
		});
	}

	// TrackBy функция для оптимизации *ngFor
	public trackByOfferId(index: number, offer: OfferCalculated): number {
		return offer?.id || index;
	}

	// Computed для получения текущих предложений
	public currentOffers = computed(() => {
		const offers = this.currentOffersData();
		return offers;
	});

	// Обновляет табы реальными данными из productOffer
	private updateTabsWithRealData(productOffer: ProductOffer): void {
		if (!productOffer.offers) {
			return;
		}

		// Используем данные OfferCalculated напрямую
		const realOffers: OfferCalculated[] = productOffer.offers;

		// Обновляем сигнал с предложениями
		this.currentOffersData.set(realOffers);

		// Обновляем tabsData с реальными данными
		this.tabsData = this.tabsData.map(tab => {
			if (tab.title === 'Предложения') {
				return {
					...tab,
					offers: realOffers,
					counter: realOffers.length,
					mainImage: productOffer.images?.[0]
						? {
								src: productOffer.images[0].path,
								description: `${productOffer.product?.brand || ''} ${productOffer.product?.name || ''}`,
							}
						: tab.mainImage,
					gallery: productOffer.images?.map(img => img.path) || tab.gallery,
				};
			}
			return tab;
		});
	}
}
