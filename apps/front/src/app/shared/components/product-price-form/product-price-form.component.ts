import {
	Component,
	EventEmitter,
	Input,
	Output,
	TemplateRef,
	OnInit,
	ViewChild,
	ChangeDetectorRef,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBaseComponent,
	FormBaseConfig,
	FormSubmitData,
} from '../form-base/form-base.component';
import { ProductPriceFormData } from './product-price-form.interface';
import { ProductPriceFormConfig, setApolloClient } from './product-price-form.config';
import { PricelistBackendService } from './services/pricelist-backend.service';
import { ApolloClient } from '@apollo/client';
import { HASURA_APOLLO_CLIENT } from '../../../app.config';
import { Apollo } from 'apollo-angular';
import { CardModule } from 'primeng/card';
import { DividerModule } from 'primeng/divider';
import { SplitterModule } from 'primeng/splitter';
import { ScrollPanelModule } from 'primeng/scrollpanel';
import { TabsModule } from 'primeng/tabs';
import { PriceListUploadTableComponent } from '../price-list-upload-table/price-list-upload-table.component';
import { convertGuidFormat } from '@ets/shared';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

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
		PriceListUploadTableComponent,
	],
	styles: [
		`
			:host ::ng-deep .custom-scrollpanel .p-scrollpanel-content {
				padding-inline: 0 1rem !important;
				padding-block: 0 1rem !important;
				height: 100%;
			}
		`,
	],
	template: `
		<div *ngIf="isFormReady; else loadingTemplate" class="wh-full">
			<p-splitter
				[panelSizes]="[50, 50]"
				[style]="{ height: '100%', border: 0, width: '100%' }"
				class="mb-8"
			>
				<ng-template #panel>
					<p-scrollpanel
						styleClass="custom-scrollpanel"
						[style]="{ width: '100%', height: '100%' }"
					>
						<ets-form-base
							[autoRenderFields]="true"
							class="wh-full flex-col px-4 pb-4"
							[config]="formConfig"
							[isEditMode]="isEditMode"
							[loading]="loading"
							[apolloClient]="apolloClient"
							(formSubmit)="onFormSubmit($event)"
							(formCancel)="onFormCancel()"
							(formReset)="onFormReset()"
							(templateInit)="onTemplateInit($event)"
						>
							<div *ngIf="formBase?.form?.get('onecId')?.value" class="mb-3">
								<a
									[href]="
										'http://10.0.20.167/ka_test_perehod_www/#e1cib/data/Справочник.ВидыЦен?ref=' +
										(convertGuidFormat(formBase.form.get('onecId')?.value) ||
											formBase.form.get('onecId')?.value)
									"
									target="_blank"
									class="text-info underline"
								>
									Открыть в 1С
								</a>
							</div>

							<div *ngIf="!template" class="wh-full flex-col">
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
										context: { $implicit: 'contractor_id' }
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
					<p-tabs
						lazy
						value="0"
						class="h-full"
						[style.--p-tabs-tab-padding]="'8px 12px'"
						style="display: flex; flex-direction: column; height: 100%"
					>
						<p-tablist style="overflow: visible !important; flex: 0 0 auto">
							<p-tab value="0">Header I</p-tab>
							<p-tab value="1">Header II</p-tab>
							<p-tab value="2">Header III</p-tab>
						</p-tablist>
						<p-tabpanels
							class="h-full"
							style="flex: 1 1 auto; min-height: 0; overflow: hidden"
						>
							<p-tabpanel value="0">
								<ets-price-list-upload-table
									*ngIf="formData?.id"
									[priceListId]="formData!.id!"
								></ets-price-list-upload-table>
								<div
									*ngIf="!formData?.id"
									class="flex  align-items-center justify-content-center p-4"
								>
									<div class="text-center">
										<i class="pi pi-info-circle text-4xl text-400 mb-3"></i>
										<p class="text-500 m-0">
											Сохраните прайс-лист для просмотра истории загрузок
										</p>
									</div>
								</div>
							</p-tabpanel>
							<p-tabpanel value="1">
								<ng-template #content>2</ng-template>
							</p-tabpanel>
							<p-tabpanel value="2">
								<ng-template #content>3</ng-template>
							</p-tabpanel>
						</p-tabpanels>
					</p-tabs>

					<!--					<p-tabs value="0">-->
					<!--						<p-tablist>-->
					<!--							<p-tab value="0">Загрузка файлов</p-tab>-->
					<!--							<p-tab value="1">Header II</p-tab>-->
					<!--							<p-tab value="2">Header III</p-tab>-->
					<!--						</p-tablist>-->
					<!--						<p-tabpanels>-->
					<!--							<p-tabpanel value="0">-->
					<!--								<ets-price-list-upload-table-->
					<!--									*ngIf="formData?.id"-->
					<!--									[priceListId]="formData!.id!"-->
					<!--								></ets-price-list-upload-table>-->
					<!--								<div-->
					<!--									*ngIf="!formData?.id"-->
					<!--									class="flex align-items-center justify-content-center p-4"-->
					<!--								>-->
					<!--									<div class="text-center">-->
					<!--										<i class="pi pi-info-circle text-4xl text-400 mb-3"></i>-->
					<!--										<p class="text-500 m-0">-->
					<!--											Сохраните прайс-лист для просмотра истории загрузок-->
					<!--										</p>-->
					<!--									</div>-->
					<!--								</div>-->
					<!--							</p-tabpanel>-->
					<!--							<p-tabpanel value="1">-->
					<!--								<p class="m-0">-->
					<!--									Sed ut perspiciatis unde omnis iste natus error sit voluptatem-->
					<!--									accusantium doloremque laudantium, totam rem aperiam, eaque ipsa-->
					<!--									quae ab illo inventore veritatis et quasi architecto beatae-->
					<!--									vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia-->
					<!--									voluptas sit aspernatur aut odit aut fugit, sed quia-->
					<!--									consequuntur magni dolores eos qui ratione voluptatem sequi-->
					<!--									nesciunt. Consectetur, adipisci velit, sed quia non numquam eius-->
					<!--									modi.-->
					<!--								</p>-->
					<!--							</p-tabpanel>-->
					<!--							<p-tabpanel value="2">-->
					<!--								<p class="m-0">-->
					<!--									At vero eos et accusamus et iusto odio dignissimos ducimus qui-->
					<!--									blanditiis praesentium voluptatum deleniti atque corrupti quos-->
					<!--									dolores et quas molestias excepturi sint occaecati cupiditate-->
					<!--									non provident, similique sunt in culpa qui officia deserunt-->
					<!--									mollitia animi, id est laborum et dolorum fuga. Et harum quidem-->
					<!--									rerum facilis est et expedita distinctio. Nam libero tempore,-->
					<!--									cum soluta nobis est eligendi optio cumque nihil impedit quo-->
					<!--									minus.-->
					<!--								</p>-->
					<!--							</p-tabpanel>-->
					<!--						</p-tabpanels>-->
					<!--					</p-tabs>-->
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
			submitButtonText: this.formData?.id ? 'Сохранить изменения' : 'Создать прайс-лист',
			cancelButtonText: 'Отмена',
			resetButtonText: 'Сбросить',
			showResetButton: true,
			apolloClient: this.apolloClient,
			// Конфигурация toast уведомлений
			toastConfig: {
				successMessage: this.formData?.id
					? 'Прайс-лист успешно обновлен!'
					: 'Прайс-лист успешно создан!',
				errorMessage: this.formData?.id
					? 'Ошибка при обновлении прайс-листа'
					: 'Ошибка при создании прайс-листа',
				showAutoToast: true,
			},
		};
	}

	// Добавляем ViewChild для доступа к FormBase
	@ViewChild(FormBaseComponent) formBase!: FormBaseComponent<ProductPriceFormData>;

	private readonly hasuraApollo = inject(HASURA_APOLLO_CLIENT);
	private readonly backApollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly pricelistBackendService = inject(PricelistBackendService);

	get apolloClient(): ApolloClient {
		return this.hasuraApollo;
	}

	/**
	 * Универсальная функция преобразования GUID ↔ refKey
	 * Автоматически определяет формат и преобразует
	 */
	convertGuidFormat(value: string | null | undefined): string | null {
		return convertGuidFormat(value);
	}

	ngOnInit(): void {
		// Инициализируем Apollo Client в конфигурации
		// Hasura клиент для формы, основной Apollo для поиска контрагентов
		setApolloClient(this.hasuraApollo, this.backApollo);
		// alert(this.componentProps.id);
		// Если есть ID, загружаем данные из Backend
		if (this.componentProps.id) {
			this.loadProductPriceDataFromBackend(this.componentProps.id);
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
	 * Загружает данные прайс-листа из Backend через PricelistResolver
	 */
	private loadProductPriceDataFromBackend(id: number): void {
		this.isLoading = true;
		this.cdr.detectChanges();

		this.pricelistBackendService.getPricelist(id).subscribe({
			next: priceData => {
				this.formData = priceData;
				this.isFormReady = true;
				this.isLoading = false;
				this.cdr.detectChanges();
			},
			error: _error => {
				this.isFormReady = true;
				this.isLoading = false;
				this.cdr.detectChanges();
				// Показываем toast уведомление об ошибке загрузки
				if (this.formBase) {
					this.formBase.showErrorToast('Ошибка при загрузке данных прайс-листа');
				}
			},
		});
	}

	// Убираем метод updateFormConfig, так как теперь используется геттер

	// Обработчики событий
	public onTemplateInit(template: TemplateRef<Any>): void {
		this.template = template;
	}

	public onFormSubmit(data: FormSubmitData<ProductPriceFormData>): void {
		// Определяем, создание это или обновление
		if (data.values.id) {
			// Для обновления используем только измененные поля + ID
			const updateData = {
				...data.valuesChanges,
				id: data.values.id,
			} as ProductPriceFormData;

			// Обновление существующего прайс-листа
			this.pricelistBackendService.updatePricelist(updateData).subscribe({
				next: updatedData => {
					this.formData = updatedData;
					this.formSubmit.emit(data);
					// Обрабатываем успешное сохранение с toast уведомлением
					this.formBase.handleSubmitSuccess(data);
				},
				error: error => {
					// Обрабатываем ошибку с toast уведомлением
					this.formBase.handleSubmitError(error, data);
				},
			});
		} else {
			// Для создания используем все данные формы
			const formData = data.values;

			// Создание нового прайс-листа
			this.pricelistBackendService.createPricelist(formData).subscribe({
				next: createdData => {
					this.formData = createdData;
					this.formSubmit.emit(data);
					// Обрабатываем успешное создание с toast уведомлением
					this.formBase.handleSubmitSuccess(data);
				},
				error: error => {
					// Обрабатываем ошибку с toast уведомлением
					this.formBase.handleSubmitError(error, data);
				},
			});
		}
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

	/**
	 * Создание прайс-листа в 1С
	 */
	public createPricelistIn1C(): void {
		if (!this.formData?.id) {
			this.formBase.showWarningToast(
				'Сначала сохраните прайс-лист, а затем создайте его в 1С',
			);
			return;
		}

		this.pricelistBackendService.createPricelistIn1C(this.formData.id).subscribe({
			next: updatedData => {
				this.formData = updatedData;
				this.formBase.showSuccessToast('Прайс-лист успешно создан в 1С!');
				this.cdr.detectChanges();
			},
			error: _error => {
				this.formBase.showErrorToast('Ошибка при создании прайс-листа в 1С');
				//console.error('1C creation error:', error);
			},
		});
	}
}
