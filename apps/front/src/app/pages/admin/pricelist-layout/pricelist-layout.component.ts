import { ChangeDetectionStrategy, Component, Inject, OnInit, ViewChild } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Table } from 'primeng/table';

import { AsyncPipe, NgIf } from '@angular/common';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { gql } from 'apollo-angular';
import { ApolloClient } from '@apollo/client/core';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';

// GraphQL запрос для Hasura
const GET_PRODUCT_PRICES = gql`
	query MyQuery {
		prdt_price {
			id
			name
			partner {
				id
				title
			}
			price_code1c
			status
			update_days
			delivery_days
			multiplicity_sale_template_id
			currency_value
			currency_id
			type
		}
	}
`;

// Интерфейс для данных из Hasura
interface ProductPrice {
	id: number;
	name: string;
	partner: {
		id: number;
		title: string;
	};
	price_code1c: string;
	status: string;
	update_days: number;
	delivery_days: number;
}

@Component({
	selector: 'ets-pricelist-layout',
	imports: [
		AsyncPipe,
		NgIf,
		TextComponent,
		TableModule,
		ButtonModule,
		InputTextModule,
		TooltipModule,
		RippleModule,
	],
	templateUrl: './pricelist-layout.component.html',
	styleUrl: './pricelist-layout.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class PricelistLayoutComponent implements OnInit {
	@ViewChild('dt') table!: Table;

	private client: ApolloClient;

	// Данные из Hasura
	public hasuraData$ = new BehaviorSubject<ProductPrice[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	// Для поиска
	public globalFilterValue = '';

	constructor(
		@Inject('HASURA_APOLLO_CLIENT') client: ApolloClient,
		private popupDynamicLayoutService: PopupDynamicLayoutService,
	) {
		this.client = client;
	}

	addPopup() {
		this.popupDynamicLayoutService.addPopup(
			ProductPriceFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '500px',
				height: '600px',
			},
			{ id: 290 },
		);
	}

	openProductPopup(productId: number) {
		this.popupDynamicLayoutService.addPopup(
			ProductPriceFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '900px',
				height: '800px',
			},
			{ id: productId },
		);
	}

	ngOnInit() {
		this.loadHasuraData();
	}

	// Загрузка данных из Hasura
	private loadHasuraData(): void {
		this.loading.next(true);

		this.client
			.query<{ prdt_price: ProductPrice[] }>({
				query: GET_PRODUCT_PRICES,
			})
			.then(result => {
				const data = result.data?.prdt_price || [];
				//console.log('Loaded data:', data);
				//console.log('Sample item structure:', data.length > 0 ? data[0] : 'No data');
				this.hasuraData$.next(data);
				this.loading.next(false);
			})
			.catch(_error => {
				//console.error('Error loading data:', error);
				this.loading.next(false);
			});
	}

	// private createDynamicComponent() {
	// 	this.popupContent.clear();
	//
	// 	const componentRef = this.popupContent.createComponent(factory);
	//
	// 	// Передача данных в динамический компонент
	// 	// if (this.componentData) {
	// 	// 	Object.assign(this.componentRef.instance, this.componentData);
	// 	// }
	//
	// 	componentRef.changeDetectorRef.detectChanges();
	// }

	// Методы для работы с PrimeNG таблицей
	onGlobalFilter(event: Event): void {
		const target = event.target as HTMLInputElement;
		this.globalFilterValue = target.value;
		//console.log('Global filter value:', this.globalFilterValue);

		// Применяем фильтр к полю name
		//this.table.filter(this.globalFilterValue, 'name', 'contains');
		this.table.filter(this.globalFilterValue, 'id', 'contains');

		// Также применяем фильтр к полю id (если это число)
	}

	getStatusClass(status: string): string {
		switch (status?.toUpperCase()) {
			case 'WK':
				return 'bg-green-100 text-green-800';
			case 'CH':
			default:
				return 'bg-red-100 text-red-800';
		}
	}

	getStatusText(status: string): string {
		switch (status?.toUpperCase()) {
			case 'WK':
				return 'Включен';
			case 'CH':
				return 'Выключен';
			default:
				return 'Выключен';
		}
	}

	// Методы для footer summary
	getTotalIds(data: ProductPrice[]): string {
		if (!data || data.length === 0) return '0';

		const ids = data.map(item => item.id).sort((a, b) => a - b);
		const minId = Math.min(...ids);
		const maxId = Math.max(...ids);

		if (minId === maxId) {
			return minId.toString();
		}

		return `${minId}-${maxId}`;
	}

	getCurrentTime(): string {
		return new Date().toLocaleString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
		});
	}
}
