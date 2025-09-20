import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	Inject,
	OnInit,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { DxInstancesPricelistsFacadeService } from './dx-instances-pricelists-facade.service';
import { AsyncPipe, JsonPipe, NgIf } from '@angular/common';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { LazyLoadingScriptService } from '../user-ext/lazy-loading-scripts.service';
import { gql } from 'apollo-angular';
import { ApolloClient } from '@apollo/client/core';
import { PopupDynamicLayoutComponent } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';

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
	imports: [AsyncPipe, NgIf, TextComponent, PopupDynamicLayoutComponent, JsonPipe],
	templateUrl: './pricelist-layout.component.html',
	styleUrl: './pricelist-layout.component.scss',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { ngSkipHydration: 'true' },
	standalone: true,
})
export class PricelistLayoutComponent implements OnInit, AfterViewInit {
	private client: ApolloClient;

	// Данные из Hasura
	public hasuraData$ = new BehaviorSubject<ProductPrice[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	constructor(
		private lazyLoadScriptService: LazyLoadingScriptService,
		private dxInstancesPriceListsFacade: DxInstancesPricelistsFacadeService,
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
			{ id: 336 },
		);
	}

	ngOnInit() {
		this.loadHasuraData();
	}

	ngAfterViewInit() {
		this.lazyLoadScriptService
			.loadScript('./assets/web-components/dev-extreme/browser/main.js')
			.subscribe();
		this.lazyLoadScriptService
			.loadCSS('./assets/web-components/dev-extreme/browser/styles.css')
			.subscribe();
	}

	// Загрузка данных из Hasura
	private loadHasuraData(): void {
		this.loading.next(true);

		this.client
			.query<{ prdt_price: [] }>({
				query: GET_PRODUCT_PRICES,
			})
			.then(result => {
				this.hasuraData$.next(result.data?.prdt_price || []);
				this.loading.next(false);
			})
			.catch(() => {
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

	// eslint-disable-next-line
	dgInstance($event: any) {
		setTimeout(() => {
			// Передаем данные из Hasura в DevExtreme таблицу
			this.dxInstancesPriceListsFacade.configureGrid($event, this.hasuraData$);
		}, 100);
	}

	// eslint-disable-next-line
	sbInstance($event: any) {
		setTimeout(() => {
			this.dxInstancesPriceListsFacade.configureSelectBox($event);
		});
	}
}
