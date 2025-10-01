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
import { UserFormData } from './user-form.interface';
import { UserFormConfig, setApolloClient } from './user-form.config';
import { ApolloClient, gql } from '@apollo/client';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
// GraphQL запрос для получения пользователя
const GET_USER = gql`
	query GetUser($id: Int!) {
		mngr_user(where: { id: { _eq: $id } }) {
			id
			name
			last_name
			partner_id
			position
			active
			user_exts {
				id
				ext
				provider_id
			}
		}
	}
`;

// Интерфейс для ответа GraphQL
interface GetUserResponse {
	mngr_user: Array<{
		id: number;
		name: string;
		last_name: string;
		partner_id: number | null;
		position: string;
		active: boolean;
		user_exts: Array<{
			id: number;
			ext: string;
		}>;
	}>;
}

@Component({
	selector: 'ets-user-form',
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
							*ngTemplateOutlet="template; context: { $implicit: 'last_name' }"
						></ng-container>
					</div>

					<ng-container
						*ngTemplateOutlet="template; context: { $implicit: 'partner_id' }"
					></ng-container>
					<ng-container
						*ngTemplateOutlet="template; context: { $implicit: 'position' }"
					></ng-container>

					<div class="form-row">
						<ng-container
							*ngTemplateOutlet="template; context: { $implicit: 'active' }"
						></ng-container>
					</div>

					<div class="form-row">
						<ng-container
							*ngTemplateOutlet="template; context: { $implicit: 'user_exts' }"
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
export class UserFormComponent implements OnInit {
	@Input() isEditMode = false;
	@Input() loading = false;
	@Input() initialData: UserFormData | null = null;
	@Input() userId: string | null = '5';

	@Output() formSubmit = new EventEmitter<FormSubmitData<UserFormData>>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();

	public template: TemplateRef<Any> | null = null;
	public isLoading = false;
	public formData: UserFormData | null = null;
	public isFormReady = false;

	// Конфигурация формы - геттер
	public get formConfig(): FormBaseConfig<UserFormData> {
		return {
			formConfig: UserFormConfig,
			initialData: this.formData,
			submitButtonText: 'Сохранить',
			cancelButtonText: 'Отмена',
			resetButtonText: 'Сбросить',
			showResetButton: true,
		};
	}

	// ViewChild для доступа к FormBase
	@ViewChild(FormBaseComponent) formBase!: FormBaseComponent<UserFormData>;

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
		if (this.userId) {
			this.loadUserData(this.userId);
		} else if (this.initialData) {
			// Если переданы начальные данные, используем их
			this.formData = this.initialData;
			this.isFormReady = true;
		} else {
			// Если нет данных, создаем пустую форму
			this.formData = {
				id: null,
				name: '',
				last_name: '',
				partner_id: null,
				position: '',
				active: true,
				user_exts: [],
			};
			this.isFormReady = true;
		}
	}

	/**
	 * Загружает данные пользователя из Hasura
	 */
	private async loadUserData(id: string): Promise<void> {
		this.isLoading = true;
		this.cdr.detectChanges();

		// Преобразуем строку в число для bigint
		const numericId = parseInt(id, 10);

		const result = await this.apollo.query<GetUserResponse>({
			query: GET_USER,
			variables: { id: numericId },
			fetchPolicy: 'network-only',
		});

		const userData = result.data.mngr_user[0];
		if (userData) {
			// Преобразуем данные из GraphQL в формат формы
			this.formData = this.transformGraphQLDataToFormData(userData);
			this.isFormReady = true;
			this.cdr.detectChanges();
		} else {
			this.isFormReady = true;
		}
	}

	/**
	 * Преобразует данные из GraphQL в формат формы
	 */
	private transformGraphQLDataToFormData(graphqlData: Any): UserFormData {
		return {
			id: graphqlData.id,
			name: graphqlData.name || '',
			last_name: graphqlData.last_name || '',
			partner_id: graphqlData.partner_id || null,
			position: graphqlData.position || '',
			active: graphqlData.active || false,
			user_exts: graphqlData.user_exts || [],
		};
	}

	// Обработчики событий
	public onTemplateInit(template: TemplateRef<Any>): void {
		this.template = template;
	}

	public onFormSubmit(data: FormSubmitData<UserFormData>): void {
		// Отправляем только измененные данные
		if (Object.keys(data.valuesChanges).length > 0) {
			//this.sendChangedDataToServer(data.valuesChanges);
		}

		this.formSubmit.emit(data);
	}

	// private sendChangedDataToServer(changedData: Partial<UserFormData>): void {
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
