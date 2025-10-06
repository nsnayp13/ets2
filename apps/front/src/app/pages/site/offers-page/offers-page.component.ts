import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	OnInit,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TabsComponent } from '@ui/components/tabs/tabs.component';
import { OffersListComponent } from '../../../shared/components/offers-list/offers-list.component';
import { OffersLeftPanelComponent } from './offers-left-panel/offers-left-panel.component';
import { CustomScrollComponent } from '@ui/components/custom-scroll/custom-scroll.component';
import { OffersStore } from '../../../shared/signal-store/offers.signal-store';
import { OffersOnlyStore } from '../../../shared/signal-store/offers-only.signal-store';
import { TabData, TabsService } from './services/tabs.service';
import { OfferCalculated, ProductOffer } from '@common/back-gql/graphql';
import { Observable } from 'rxjs';
import {
	LocalStorageSyncService,
	ProductOfferData,
} from '../../../core/services/local-storage-sync.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { PrimarySessionFacade } from '../../../core/facades/primary-session.facade';
import { GetDataFromUrlService } from '../../../shared/components/header/services/get-data-from-url.service';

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
	private readonly offersOnlyStore = inject(OffersOnlyStore);
	private readonly tabsService = inject(TabsService);
	private readonly localStorageSyncService = inject(LocalStorageSyncService);
	private readonly notificationToastService = inject(NotificationToastService);
	private readonly getDataFromUrlService = inject(GetDataFromUrlService);

	// ===== Data state =====
	public productOffer$: Observable<ProductOffer> | null = null;
	public error: string | null = null;
	public productOfferData = signal<ProductOfferData | null>(null);

	// Единый сигнал представления предложений из store
	public offersSig = computed(() => {
		// это сигнал для левой панели в ней нужно передавать все данные, не только offers
		const productOffersData = this.offersStore.productOffer();
		return {
			productOffer: productOffersData,
			offers: productOffersData?.offers ?? [],
			images: productOffersData?.images ?? [],
			kits: productOffersData?.kits ?? [],
			product: productOffersData?.product ?? null,
		};
	});

	// Оптимизированный сигнал только для offers (без kits, images и т.д.)
	public offersOnlySig = computed(() => {
		const offersData = this.offersOnlyStore.offers();
		return {
			offers: offersData,
			hasOffers: offersData.length > 0,
			offersCount: offersData.length,
		};
	});

	public dataFromUrl = computed(() => this.getDataFromUrlService.getPathSegments());
	public clickedOem = signal<string | null>(null);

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
			kits: [],
			kitsList: [],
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
		// TODO: не работает функционал восстановления вкладки
		// Восстанавливаем активную корзину при перезагрузке
		const restoredBasketId = this.primarySessionFacade.getPrimaryActiveBasketId?.()
			? this.primarySessionFacade.getPrimaryActiveBasketId()
			: null;
		if (restoredBasketId) {
			this.localStorageSyncService.setBasketActiveId(restoredBasketId);
		}

		const oemCode = this.getDataFromUrlService.extractFromUrl(/\/offers\/[^/]+\/([^/#?]+)/, 1);
		if (oemCode) {
			this.offersStore.searchByOem(oemCode);
			this.offersOnlyStore.searchByOem(oemCode);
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
	public onTabChange(_event: string): void {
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

	public onOemClicked(oem: string): void {
		this.clickedOem.set(oem);
	}

	public onBreadcrumbRootClick(): void {
		const originalOem = this.dataFromUrl()[2];
		if (originalOem) {
			this.clickedOem.set(null);
			this.offersOnlyStore.searchByOem(originalOem);
		}
	}
}
