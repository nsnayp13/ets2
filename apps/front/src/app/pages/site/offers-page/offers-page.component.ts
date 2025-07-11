import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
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
export class OffersPageComponent implements OnInit {
	constructor(
		private offersService: OffersService,
		private localStorageSyncService: LocalStorageSyncService,
	) {
		// Реактивное отслеживание изменений productOffer
		effect(() => {
			const productOfferData = this.localStorageSyncService.getProductOffer()();

			if (productOfferData && productOfferData.productId && productOfferData.hitId) {
				this.productOfferData.set(productOfferData);
				this.loadProductData(
					productOfferData.productId.toString(),
					productOfferData.hitId.toString(),
					productOfferData.basketId?.toString() || '',
				);
			} else {
				this.productOfferData.set(null);
				this.productOffer$ = null;
			}
		});

		// Реактивное обновление табов при получении данных productOffer
		effect(() => {
			// Подписываемся на изменения productOffer$
			if (this.productOffer$) {
				this.productOffer$.subscribe({
					next: productOffer => {
						if (productOffer && productOffer.offers) {
							this.updateTabsWithRealData(productOffer);
						}
					},
					error: _error => {
						// Обработка ошибки без логирования
					},
				});
			}
		});
	}

	// Данные о товаре
	public productOffer$: Observable<ProductOffer> | null = null;
	public error: string | null = null;

	// Реактивные данные из localStorage
	public productOfferData = signal<ProductOfferData | null>(null);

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

	ngOnInit(): void {
		// Синхронизируем данные при инициализации компонента
		this.localStorageSyncService.syncProductOfferFromStorage();

		// Если данных нет, показываем fallback
		const currentData = this.localStorageSyncService.getProductOffer()();
		if (!currentData || !currentData.productId || !currentData.hitId) {
			// Fallback на тестовые данные если localStorage пустой
			this.productOffer$ = this.offersService.getProductOfferList('1', '1', '1');
		}
	}

	/**
	 * Загружает данные для конкретного товара по productId, hitId и basketId
	 */
	private loadProductData(productId: string, hitId: string, basketId: string): void {
		// Загружаем данные через GraphQL
		this.productOffer$ = this.offersService.getProductOfferList(productId, hitId, basketId);

		// Подписываемся на ошибки
		this.productOffer$.subscribe({
			next: _data => {
				this.error = null;
			},
			error: error => {
				this.error = error.message || 'Ошибка загрузки данных товара';
				this.productOffer$ = null;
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

	// Вспомогательные методы
	private getBrandLogo(brand: string): string {
		// Логика для определения логотипа бренда
		const brandLower = brand?.toLowerCase() || '';
		if (brandLower.includes('zf')) return 'logo-zf.svg';
		if (brandLower.includes('bosch')) return 'logo-bosch.svg';
		// Добавьте другие бренды по необходимости
		return 'logo-default.svg';
	}

	private parseWeight(weight: string | null | undefined): number {
		if (!weight) return 0;
		const parsed = parseFloat(weight.toString());
		return isNaN(parsed) ? 0 : parsed;
	}
}
