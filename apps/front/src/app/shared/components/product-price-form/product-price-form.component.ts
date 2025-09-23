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
import { CardModule } from 'primeng/card';
import { DividerModule } from 'primeng/divider';
import { SplitterModule } from 'primeng/splitter';
import { ScrollPanelModule } from 'primeng/scrollpanel';
import { TabsModule } from 'primeng/tabs';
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
			coef
			trusted
			delivery_prob
			delivery_prob_id
			min_sum
			auto_loading_formulas
			auto_loading_email
			auto_loading_enabled
		}
	}
`;

// Интерфейс для ответа GraphQL
interface GetProductPriceResponse {
	prdt_price: Array<{
		id: number;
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
		coef: number;
		trusted: boolean | null;
		delivery_prob: number | null;
		delivery_prob_id: number | null;
		min_sum: string | null;
		auto_loading_formulas: string[] | null;
		auto_loading_email: string | null;
		auto_loading_enabled: boolean | null;
	}>;
}

@Component({
	selector: 'ets-product-price-form',
	standalone: true,
	imports: [
		CommonModule,
		FormBaseComponent,
		CardModule,
		DividerModule,
		SplitterModule,
		ScrollPanelModule,
		TabsModule,
	],
	template: `
		<div *ngIf="isFormReady; else loadingTemplate" class="flexfullwh">
			<p-splitter
				[panelSizes]="[50, 50]"
				[style]="{ height: '100%', border: 0, width: '100%' }"
				class="mb-8"
			>
				<ng-template #panel>
					<p-scrollpanel [style]="{ width: '100%', height: '100%', padding: '0 12px' }">
						<ets-form-base
							[autoRenderFields]="true"
							class="flexfullwh flex-col"
							[config]="formConfig"
							[isEditMode]="isEditMode"
							[loading]="loading"
							[apolloClient]="apolloClient"
							(formSubmit)="onFormSubmit($event)"
							(formCancel)="onFormCancel()"
							(formReset)="onFormReset()"
							(templateInit)="onTemplateInit($event)"
						>
							<div *ngIf="!template" class="flexfullwh flex-col">
								<!--								<p-divider align="left">-->
								<!--									<b>Основные настройки</b>-->
								<!--								</p-divider>-->
								<div class="flex flex-row gap-2">
									<ng-container
										*ngTemplateOutlet="template; context: { $implicit: 'name' }"
									></ng-container>
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'status' }
										"
									></ng-container>
								</div>

								<ng-container
									*ngTemplateOutlet="
										template;
										context: { $implicit: 'partner_id' }
									"
								></ng-container>
								<ng-container
									*ngTemplateOutlet="
										template;
										context: { $implicit: 'price_code1c' }
									"
								></ng-container>

								<div class="form-row">
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'update_days' }
										"
									></ng-container>
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'delivery_days' }
										"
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
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'currency_value' }
										"
									></ng-container>
								</div>
								<p-divider align="left">
									<b>Ценообразование</b>
								</p-divider>

								<div class="form-row">
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'currency_id' }
										"
									></ng-container>
									<ng-container
										*ngTemplateOutlet="template; context: { $implicit: 'type' }"
									></ng-container>
								</div>
								<div class="form-row">
									<ng-container
										*ngTemplateOutlet="template; context: { $implicit: 'coef' }"
									></ng-container>
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'trusted' }
										"
									></ng-container>
								</div>
								<div class="form-row">
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'delivery_prob' }
										"
									></ng-container>
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'delivery_prob_id' }
										"
									></ng-container>
								</div>
								<div class="form-row">
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'min_sum' }
										"
									></ng-container>
								</div>

								<p-divider align="left">
									<b>Автозагрузка</b>
								</p-divider>
								<div class="form-row">
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'auto_loading_enabled' }
										"
									></ng-container>
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'auto_loading_email' }
										"
									></ng-container>
								</div>
								<div class="form-row">
									<ng-container
										*ngTemplateOutlet="
											template;
											context: { $implicit: 'auto_loading_formulas' }
										"
									></ng-container>
								</div>
							</div>
						</ets-form-base>
					</p-scrollpanel>
				</ng-template>
				<ng-template #panel>
					<p-tabs value="0">
						<p-tablist>
							<p-tab value="0">Header I</p-tab>
							<p-tab value="1">Header II</p-tab>
							<p-tab value="2">Header III</p-tab>
						</p-tablist>
						<p-tabpanels>
							<p-tabpanel value="0">
								<p class="m-0">
									Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
									eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut
									enim ad minim veniam, quis nostrud exercitation ullamco laboris
									nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor
									in reprehenderit in voluptate velit esse cillum dolore eu fugiat
									nulla pariatur. Excepteur sint occaecat cupidatat non proident,
									sunt in culpa qui officia deserunt mollit anim id est laborum.
								</p>
							</p-tabpanel>
							<p-tabpanel value="1">
								<p class="m-0">
									Sed ut perspiciatis unde omnis iste natus error sit voluptatem
									accusantium doloremque laudantium, totam rem aperiam, eaque ipsa
									quae ab illo inventore veritatis et quasi architecto beatae
									vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia
									voluptas sit aspernatur aut odit aut fugit, sed quia
									consequuntur magni dolores eos qui ratione voluptatem sequi
									nesciunt. Consectetur, adipisci velit, sed quia non numquam eius
									modi.
								</p>
							</p-tabpanel>
							<p-tabpanel value="2">
								<p class="m-0">
									At vero eos et accusamus et iusto odio dignissimos ducimus qui
									blanditiis praesentium voluptatum deleniti atque corrupti quos
									dolores et quas molestias excepturi sint occaecati cupiditate
									non provident, similique sunt in culpa qui officia deserunt
									mollitia animi, id est laborum et dolorum fuga. Et harum quidem
									rerum facilis est et expedita distinctio. Nam libero tempore,
									cum soluta nobis est eligendi optio cumque nihil impedit quo
									minus.
								</p>
							</p-tabpanel>
						</p-tabpanels>
					</p-tabs>
				</ng-template>
			</p-splitter>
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
	@Input() componentProps!: { id: number };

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
		// alert(this.componentProps.id);
		// Если есть ID, загружаем данные
		if (this.componentProps.id) {
			this.loadProductPriceData(this.componentProps.id.toString());
		} else if (this.initialData) {
			// Если переданы начальные данные, используем их
			this.formData = this.initialData;
			this.isFormReady = true;
		} else {
			// Если нет данных, создаем пустую форму
			this.isFormReady = true;
		}
		this.cdr.detectChanges();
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
			this.formData = this.transformGraphQLDataToFormData(priceData);
		}
		this.isFormReady = true;
		this.cdr.detectChanges();
	}

	/**
	 * Преобразует данные из GraphQL в формат формы
	 */
	private transformGraphQLDataToFormData(graphqlData: Any): ProductPriceFormData {
		return {
			id: graphqlData.id,
			name: graphqlData.name || '',
			partner_id: graphqlData.partner_id || null,
			price_code1c: graphqlData.price_code1c || '',
			status: graphqlData.status || '',
			update_days: graphqlData.update_days || 0,
			delivery_days: graphqlData.delivery_days || 0,
			multiplicity_sale_template_id: graphqlData.multiplicity_sale_template_id || null,
			currency_value: graphqlData.currency_value || null,
			currency_id: graphqlData.currency_id || null,
			type: graphqlData.type || '',
			// Добавляем недостающие поля
			coef: graphqlData.coef || 1,
			trusted: graphqlData.trusted || null,
			delivery_prob: graphqlData.delivery_prob || null,
			delivery_prob_id: graphqlData.delivery_prob_id || null,
			min_sum: graphqlData.min_sum || null,
			auto_loading_formulas: graphqlData.auto_loading_formulas || null,
			auto_loading_email: graphqlData.auto_loading_email || null,
			auto_loading_enabled: graphqlData.auto_loading_enabled || null,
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
