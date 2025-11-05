import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';
import { TabsComponent } from '@ui/components/tabs/tabs.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { CardComponent } from '@ui/components/card/card.component';
import { HrComponent } from '@ui/components/hr/hr.component';
import { LoadingSpinnerComponent } from '@ui/components/loading-spinner/loading-spinner.component';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { LoyaltyService } from '../../../shared/services/loyalty.service';
import { LoyaltyStore } from '../../../shared/signal-store/loyalty.signal-store';
import { environment } from '../../../../environments/environment';

@Component({
	selector: 'ets-loyalty-page',
	imports: [
		CommonModule,
		TabsComponent,
		HeadlineComponent,
		CardComponent,
		HrComponent,
		Tabs,
		TabList,
		Tab,
		TabPanels,
		TabPanel,
		LoadingSpinnerComponent,
	],
	templateUrl: './loyalty-page.component.html',
	styleUrl: './loyalty-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltyPageComponent {
	private loyaltyService = inject(LoyaltyService);
	private loyaltyStore = inject(LoyaltyStore);
	private platformId = inject(PLATFORM_ID);

	loyaltyItems = this.loyaltyStore.items;
	apiUrlImages = environment.apiUrlImages;
	isBrowser = isPlatformBrowser(this.platformId);

	constructor() {
		this.loyaltyService.initQuery();
	}
	// Мок-данные для lib-tabs
	tabsData = [
		{
			title: 'Одежда',
			content:
				'Добро пожаловать в программу лояльности. Здесь краткая сводка по вашим бонусам.',
		},
		{
			title: 'Спецодежда',
			content: 'Здесь отображается история операций: начисления и списания бонусов.',
		},
		{
			title: 'Аксессуары',
			content: 'Подробные условия участия и правила использования бонусных Аксессуары.',
		},
		{
			title: 'Инструмент',
			content: 'Подробные условия участия и правила использования Инструмент.',
		},
		{
			title: 'Все сувениры',
			content: 'Подробные условия участия и правила использования Все сувениры.',
		},
	];
}
