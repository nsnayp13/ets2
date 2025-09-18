import {
	Component,
	EventEmitter,
	Input,
	Output,
	TemplateRef,
	Inject,
	OnInit,
	ViewChild,
	ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBaseComponent,
	FormBaseConfig,
	FormSubmitData,
} from '../form-base/form-base.component';
import { ProductPriceFormData } from './product-price-form.interface';
import { ProductPriceFormConfig, setApolloClient } from './product-price-form.config';
import { ApolloClient, gql } from '@apollo/client';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// GraphQL запрос для получения прайс-листа
const GET_PRODUCT_PRICE = gql`
	query GetProductPrice($id: bigint!) {
		prdt_price(where: { id: { _eq: $id } }) {
			id
			name
			partner_id
			price_code1c
			status
			update_days
			currency_value
			delivery_days
			type
			multiplicity_sale_template_id
			currency_id
		}
	}
`;

// Интерфейс для ответа GraphQL
interface GetProductPriceResponse {
	prdt_price: Array<{
		id: number; // bigint в GraphQL соответствует number в TypeScript
		name: string;
		partner: {
			id: number;
			title: string;
		};
		price_code1c: string;
		status: string;
		update_days: number;
		currency_value: number;
		delivery_days: number;
		type: string;
		multiplicity_sale_template_id: number;
		currency_id: number;
		items: Array<{
			id: number;
			name: string;
			price: number;
			category: string;
		}>;
		products: Array<{
			id: number;
			title: string;
		}>;
	}>;
}

@Component({
	selector: 'ets-product-price-form',
	standalone: true,
	imports: [CommonModule, FormBaseComponent],
	template: `
		<div *ngIf="isFormReady; else loadingTemplate">
			<ets-form-base
				[config]="formConfig"
				[isEditMode]="isEditMode"
				[loading]="loading"
				[apolloClient]="apolloClient"
				(formSubmit)="onFormSubmit($event)"
				(formCancel)="onFormCancel()"
				(formReset)="onFormReset()"
				(templateInit)="onTemplateInit($event)"
			>
				<div *ngIf="template">
					<div class="flex flex-row gap-2">
						<ng-container
							*ngTemplateOutlet="template; context: { $implicit: 'name' }"
						></ng-container>
						<ng-container
							*ngTemplateOutlet="template; context: { $implicit: 'status' }"
						></ng-container>
					</div>

					<ng-container
						*ngTemplateOutlet="template; context: { $implicit: 'partner_id' }"
					></ng-container>
					<ng-container
						*ngTemplateOutlet="template; context: { $implicit: 'price_code1c' }"
					></ng-container>

					<div class="form-row">
						<ng-container
							*ngTemplateOutlet="template; context: { $implicit: 'update_days' }"
						></ng-container>
						<ng-container
							*ngTemplateOutlet="template; context: { $implicit: 'delivery_days' }"
						></ng-container>
					</div>

					<div class="form-row">
						<ng-container
							*ngTemplateOutlet="
								template;
								context: { $implicit: 'multiplicity_sale_template_id' }
							"
						></ng-container>
						<ng-container
							*ngTemplateOutlet="template; context: { $implicit: 'currency_value' }"
						></ng-container>
					</div>

					<div class="form-row">
						<ng-container
							*ngTemplateOutlet="template; context: { $implicit: 'currency_id' }"
						></ng-container>
						<ng-container
							*ngTemplateOutlet="template; context: { $implicit: 'type' }"
						></ng-container>
					</div>
				</div>
			</ets-form-base>
		</div>

		<ng-template #loadingTemplate>
			<div class="flex align-items-center justify-content-center p-4">
				<i class="pi pi-spin pi-spinner mr-2"></i>
				<span>Загрузка данных формы...</span>
			</div>
		</ng-template>
	`,
})
export class ProductPriceFormComponent implements OnInit {
	@Input() isEditMode = false;
	@Input() loading = false;
	@Input() initialData: ProductPriceFormData | null = null;
	@Input() priceId: string | null = '187';

	@Output() formSubmit = new EventEmitter<FormSubmitData<ProductPriceFormData>>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();

	public template: TemplateRef<Any> | null = null;
	public isLoading = false;
	public formData: ProductPriceFormData | null = null;
	public isFormReady = false; // Добавляем флаг готовности формы

	// Конфигурация формы - теперь это геттер
	public get formConfig(): FormBaseConfig<ProductPriceFormData> {
		return {
			formConfig: ProductPriceFormConfig,
			initialData: this.formData,
			submitButtonText: 'Сохранить',
			cancelButtonText: 'Отмена',
			resetButtonText: 'Сбросить',
			showResetButton: true,
		};
	}

	// Добавляем ViewChild для доступа к FormBase
	@ViewChild(FormBaseComponent) formBase!: FormBaseComponent<ProductPriceFormData>;

	constructor(
		@Inject('HASURA_APOLLO_CLIENT') private readonly apollo: ApolloClient,
		private readonly cdr: ChangeDetectorRef,
	) {}

	get apolloClient(): ApolloClient {
		return this.apollo;
	}

	ngOnInit(): void {
		// Инициализируем Apollo Client в конфигурации
		setApolloClient(this.apollo);

		// Если есть ID, загружаем данные
		if (this.priceId) {
			this.loadProductPriceData(this.priceId);
		} else if (this.initialData) {
			// Если переданы начальные данные, используем их
			this.formData = this.initialData;
			this.isFormReady = true;
		} else {
			// Если нет данных, создаем пустую форму
			this.isFormReady = true;
		}
	}

	/**
	 * Загружает данные прайс-листа из Hasura
	 */
	private async loadProductPriceData(id: string): Promise<void> {
		this.isLoading = true;
		this.cdr.detectChanges();

		// Преобразуем строку в число для bigint
		const numericId = parseInt(id, 10);

		const result = await this.apollo.query<GetProductPriceResponse>({
			query: GET_PRODUCT_PRICE,
			variables: { id: numericId },
			fetchPolicy: 'network-only',
		});

		const priceData = result.data.prdt_price[0];
		if (priceData) {
			// Преобразуем данные из GraphQL в формат формы
			this.formData = this.transformGraphQLDataToFormData(priceData);
			this.isFormReady = true; // Форма готова к отображению
			this.cdr.detectChanges();
		} else {
			this.isFormReady = true; // Все равно показываем форму
		}
	}

	/**
	 * Преобразует данные из GraphQL в формат формы
	 */
	private transformGraphQLDataToFormData(graphqlData: Any): ProductPriceFormData {
		return {
			id: graphqlData.id,
			name: graphqlData.name || '',
			partner_id: graphqlData.partner_id || null, // Изменяем на partner_id
			price_code1c: graphqlData.price_code1c || '',
			status: graphqlData.status || '',
			update_days: graphqlData.update_days || 0,
			delivery_days: graphqlData.delivery_days || 0,
			multiplicity_sale_template_id: graphqlData.multiplicity_sale_template_id || null,
			currency_value: graphqlData.currency_value || null,
			currency_id: graphqlData.currency_id || null,
			type: graphqlData.type || '',
		};
	}

	// Убираем метод updateFormConfig, так как теперь используется геттер

	// Обработчики событий
	public onTemplateInit(template: TemplateRef<Any>): void {
		this.template = template;
	}

	public onFormSubmit(data: FormSubmitData<ProductPriceFormData>): void {
		// Теперь можно отправить на сервер только измененные данные
		if (Object.keys(data.valuesChanges).length > 0) {
			// Отправляем только измененные поля
			//this.sendChangedDataToServer(data.valuesChanges);
		}

		this.formSubmit.emit(data);
	}

	// private sendChangedDataToServer(changedData: Partial<ProductPriceFormData>): void {
	// 	// Здесь можно отправить только измененные данные на сервер
	// 	// Например, через GraphQL mutation или REST API
	// }

	public onFormCancel(): void {
		this.formCancel.emit();
	}

	public onFormReset(): void {
		this.formReset.emit();
	}
}
