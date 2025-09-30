import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OnInit } from '@angular/core';

import { TabsComponent } from '@ui/components/tabs/tabs.component';
import { OffersListComponent } from '../../../shared/components/offers-list/offers-list.component';
import { OffersLeftPanelComponent } from './offers-left-panel/offers-left-panel.component';
import { CustomScrollComponent } from '@ui/components/custom-scroll/custom-scroll.component';
import { OffersStore } from '../../../shared/signal-store/offers.signal-store';
import { TabsService, TabData } from './services/tabs.service';
import { ProductOffer, OfferCalculated } from '@common/back-gql/graphql';
import { Observable } from 'rxjs';
import {
	LocalStorageSyncService,
	ProductOfferData,
} from '../../../core/services/local-storage-sync.service';
import { signal, effect, computed } from '@angular/core';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { Router } from '@angular/router';
import { GetDataFromUrlService } from '../../../shared/components/header/services/get-data-from-url.service';
import { PrimarySessionFacade } from '../../../core/facades/primary-session.facade';

interface TabChangeEvent {
	previousTab: TabData;
	newTab: TabData;
	previousIndex: number;
	newIndex: number;
	event: Event;
}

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
	// ===== Services =====
	private readonly offersStore = inject(OffersStore);
	private readonly tabsService = inject(TabsService);
	private readonly localStorageSyncService = inject(LocalStorageSyncService);
	private readonly notificationToastService = inject(NotificationToastService);
	private readonly router = inject(Router);
	private readonly getDataFromUrlService = inject(GetDataFromUrlService);

	// ===== Data state =====
	public productOffer$: Observable<ProductOffer> | null = null;
	public error: string | null = null;
	public productOfferData = signal<ProductOfferData | null>(null);

	// Единый сигнал представления предложений из store
	public offersSig = computed(() => {
		const productOffersData = this.offersStore.productOffer();
		return {
			productOffer: productOffersData,
			offers: productOffersData?.offers ?? [],
			images: productOffersData?.images ?? [],
			kits: productOffersData?.kits ?? [],
			product: productOffersData?.product ?? null,
		};
	});

	public dataFromUrl = computed(() => this.getDataFromUrlService.getUrlDataArray());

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
	];
	public showLeftPanelMobile = false;

	// Проксируем ProductOffer из store для шаблона
	public productOfferView = computed(() => this.offersStore.productOffer());

	constructor(private primarySessionFacade: PrimarySessionFacade) {
		// Эффект для отслеживания изменений в localStorage и обновления сигнала productOfferData
		// effect(() => {
		// 	const productOfferData = this.localStorageSyncService.getProductOffer()();
		// 	this.productOfferData.set(productOfferData);
		// });

		// Подписка на store: обновляем вкладки при изменении productOffer
		effect(() => {
			const productOffersData = this.offersStore.productOffer();
			if (!productOffersData) return;
			this.error = null;
			this.updateTabsWithRealData(productOffersData);
		});

		// Подписка на ошибки store
		effect(() => {
			const error = this.offersStore.error();
			if (error) {
				this.notificationToastService.addToast(error, 'error');
			}
		});
	}

	ngOnInit(): void {
		// Восстанавливаем активную корзину при перезагрузке
		const restoredBasketId = this.primarySessionFacade.getPrimaryActiveBasketId?.()
			? this.primarySessionFacade.getPrimaryActiveBasketId()
			: null;
		if (restoredBasketId) {
			this.localStorageSyncService.setBasketActiveId(restoredBasketId);
		}

		const oemCode = this.dataFromUrl()[2];
		if (oemCode) {
			this.offersStore.searchByOem(oemCode);
			return;
		}

		// Если нет OEM в URL — показать тост
		this.showSearchRequiredToast();
	}

	/**
	 * Показывает toast о необходимости выполнить поиск
	 */
	private showSearchRequiredToast(): void {
		this.notificationToastService.addToast(
			'Необходимо выполнить поиск продукта для просмотра предложений',
			'warning',
		);
	}

	/** Переключает состояние левой панели на мобильной версии */
	public toggleLeftPanelMobile(): void {
		this.showLeftPanelMobile = !this.showLeftPanelMobile;
	}

	/** Обработчик смены таба */
	public onTabChange(_event: TabChangeEvent): void {
		// Обработка смены таба
	}

	// TrackBy функция для оптимизации *ngFor
	public trackByOfferId(index: number, offer: OfferCalculated): number {
		return offer?.id || index;
	}

	// Обновляет табы реальными данными из productOffer
	private updateTabsWithRealData(productOffer: ProductOffer): void {
		this.tabsData = this.tabsService.updateTabsData(this.tabsData, productOffer);
	}

	// Обработчик выбора продукта из поиска (для использования в других компонентах)
	public onProductSelected(event: { productId: number; hitId: number }): void {
		this.offersStore.loadByIds(String(event.productId), String(event.hitId));
	}

	// Публичные методы для обновления из других компонентов
	public refreshOffers(): void {
		this.offersStore.refresh();
	}

	public searchByOem(oem: string): void {
		this.offersStore.searchByOem(oem);
	}

	public loadByIds(productId: string, hitId: string, basketId?: string): void {
		this.offersStore.loadByIds(productId, hitId, basketId);
	}
}
