import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TabsComponent } from '@ui/components/tabs/tabs.component';
import {
	Offer,
	OffersListComponent,
} from '../../../shared/components/offers-list/offers-list.component';
import { OffersLeftPanelComponent } from './offers-left-panel/offers-left-panel.component';
import { LoggerService } from '../../../core/services/logger.service';
import { CustomScrollComponent } from '@ui/components/custom-scroll/custom-scroll.component';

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
	offers?: Offer[];
	counter?: number;
}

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
	constructor(
		private logger: LoggerService,
		private route: ActivatedRoute,
		private router: Router,
	) {}

	// Параметры из URL
	public brand: string | null = null;
	public oem: string | null = null;

	public mockOffers: Offer[] = [
		{
			id: 1,
			logo: 'logo-zf.svg',
			brand: 'ZF',
			partNumber: '1315202037',
			name: 'Вал первичный',
			location: 'ETC 187 Москва',
			qty: 8,
			weight: 7.7,
			price: 24140,
			available: true,
			imagesCount: 4,
		},
		{
			id: 2,
			logo: 'logo-zf.svg',
			brand: 'ZF',
			partNumber: '1315202037',
			name: 'Вал первичный',
			location: 'ETC 574 Набережные Челны',
			qty: 1,
			weight: 7.7,
			price: 24140,
			available: true,
			imagesCount: 4,
		},
		{
			id: 3,
			logo: 'logo-zf.svg',
			brand: 'ZF',
			partNumber: '1315202037',
			name: 'Вал первичный',
			location: 'ETC 624 Челябинск',
			qty: 2,
			weight: 7.7,
			price: 24140,
			available: true,
			imagesCount: 4,
		},
		{
			id: 4,
			logo: 'logo-zf.svg',
			brand: 'ZF',
			partNumber: '1315202037',
			name: 'Вал первичный',
			location: 'ETC 305 Екатеринбург',
			qty: 2,
			weight: 7.7,
			price: 25951,
			available: true,
			imagesCount: 4,
		},
		{
			id: 5,
			logo: 'logo-zf.svg',
			brand: 'ZF',
			partNumber: '1315202037',
			name: 'Вал первичный',
			location: 'ETC 480 Краснодар',
			qty: 2,
			weight: 7.7,
			price: 24140,
			available: true,
			imagesCount: 5,
		},
	];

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
			offers: this.mockOffers,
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
		{
			title: 'Дополнительный таб 3',
			content: 'Демо-контент для дополнительного таба 3.',
		},
		{
			title: 'Дополнительный таб 4',
			content: 'Демо-контент для дополнительного таба 4.',
		},
		{
			title: 'Дополнительный таб 5',
			content: 'Демо-контент для дополнительного таба 5.',
		},
	];

	public isSidebarOpen = false;

	showLeftPanelMobile = false;

	/** Состояние расширенного FAB */
	public isFabExpanded = false;

	/** Переключает состояние расширенного FAB */
	public toggleFabExpanded(): void {
		this.isFabExpanded = !this.isFabExpanded;
	}

	/** Переключает фильтры */
	public toggleFilters(): void {
		// TODO: Реализовать логику фильтров
	}

	/** Открывает поиск */
	public openSearch(): void {
		// TODO: Реализовать логику поиска
	}

	/** Переключает состояние левой панели на мобильной версии */
	public toggleLeftPanelMobile(): void {
		this.showLeftPanelMobile = !this.showLeftPanelMobile;
	}

	/** Обработчик смены таба */
	public onTabChange(event: TabChangeEvent): void {
		this.logger.info('🔄 Смена таба:', {
			from: event.previousTab?.title,
			to: event.newTab?.title,
			fromIndex: event.previousIndex,
			toIndex: event.newIndex,
		});
	}

	ngOnInit(): void {
		// Получаем параметры из URL
		this.route.params.subscribe(params => {
			this.brand = params['brand'] || null;
			this.oem = params['oem'] || null;

			if (this.brand && this.oem) {
				this.logger.info('Offers page with params:', { brand: this.brand, oem: this.oem });
				// Здесь можно загрузить данные для конкретного товара
				this.loadProductData(this.brand, this.oem);
			} else {
				this.logger.info('Offers page without params - showing default content');
			}
		});
	}

	/**
	 * Загружает данные для конкретного товара по brand и oem
	 */
	private loadProductData(brand: string, oem: string): void {
		// Здесь должна быть логика загрузки данных для конкретного товара
		// Например, вызов API для получения информации о товаре
		this.logger.info(`Loading product data for brand: ${brand}, oem: ${oem}`);

		// Обновляем заголовок страницы с информацией о товаре
		if (this.tabsData.length > 0 && this.tabsData[0].mainImage) {
			this.tabsData[0].mainImage.description = `${oem} ${brand.toUpperCase()} ${this.tabsData[0].mainImage.description.split(' ').slice(2).join(' ')}`;
		}
	}
}
