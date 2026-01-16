import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	inject,
	Input,
	OnChanges,
	OnInit,
	SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { Textarea } from 'primeng/textarea';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { Apollo, gql } from 'apollo-angular';
import { map } from 'rxjs';
import {
	GET_MEETINGS,
	GetMeetingsResponse,
	GetMeetingsVariables,
	UPDATE_MEETING,
	UpdateMeetingResponse,
	UpdateMeetingVariables,
} from './meets-form.graphql';
import { MeetingOutput, MeetingUpdateInput } from '@common/back-gql/graphql';
import { GET_CLIENT, GetClientResponse } from '../../client-form/client-form.graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../../../core/services/logger.service';
import { UserSignalStore, UserState } from '../../../../../shared/signal-store/user.signal-store';
import { PhotoUploadComponent } from '@ets/shared';
import { TruncatePipe } from '../../../../../shared/pipes/truncate.pipe';

// GraphQL запрос для получения пользователей
const GET_USERS = gql`
	query GetUsers($filter: UserFilterInput) {
		users(filter: $filter) {
			id
			name
			secondName
			lastName
		}
	}
`;

interface SelectOption {
	label: string;
	value: number | string;
}

@Component({
	selector: 'ets-meets-form',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		SelectModule,
		DatePicker,
		InputTextModule,
		InputNumberModule,
		ButtonModule,
		Textarea,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
		PhotoUploadComponent,
		TruncatePipe,
	],
	templateUrl: './meets-form.component.html',
	styleUrl: './meets-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MeetsFormComponent implements OnInit, OnChanges {
	private readonly fb = new FormBuilder();
	private readonly apollo = inject(Apollo);
	private readonly notificationService = inject(NotificationToastService);
	private readonly logger = inject(LoggerService);
	private readonly userStore = inject(UserSignalStore);
	public readonly cdr = inject(ChangeDetectorRef);

	private _componentProps?: { id?: number };
	private meetingId: string | null = null;
	isLoading = false;
	isEditMode = false;
	// Отслеживание режима редактирования для каждого поля
	fieldEditModes: Record<string, boolean> = {};
	// Сохранение исходных значений для отката
	private originalValues: Record<string, unknown> = {};

	@Input()
	set componentProps(value: { id?: number } | undefined) {
		this._componentProps = value;
		if (value?.id) {
			this.loadMeetingData(value.id);
			this.loadAddresses();
		}
	}

	get componentProps(): { id?: number } | undefined {
		return this._componentProps;
	}

	// Опции для селектов
	addressOptions: SelectOption[] = [];
	aggregatorOptions: SelectOption[] = [];

	// Реактивная форма
	meetsForm!: FormGroup;

	// Проверка валидности полей (геттеры, работают поверх реактивной формы)
	isAddressInvalid(): boolean {
		const control = this.meetsForm?.get('addressId');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	isDateInvalid(): boolean {
		const control = this.meetsForm?.get('meetDate');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	isAggregatorInvalid(): boolean {
		const control = this.meetsForm?.get('aggregatorId');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	isPotentialInvalid(): boolean {
		const control = this.meetsForm?.get('potential');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	isSpecializationInvalid(): boolean {
		const control = this.meetsForm?.get('specialization');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	isGrowthPointsInvalid(): boolean {
		const control = this.meetsForm?.get('growthPoints');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	isWirksamSales3mInvalid(): boolean {
		const control = this.meetsForm?.get('wirksamSales3m');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	isWirksamSalesInvalid(): boolean {
		const control = this.meetsForm?.get('wirksamSales');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	isDescriptionInvalid(): boolean {
		const control = this.meetsForm?.get('description');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	// Ошибки полей
	addressErrors() {
		return this.getFieldErrors('addressId');
	}
	dateErrors() {
		return this.getFieldErrors('meetDate');
	}
	aggregatorErrors() {
		return this.getFieldErrors('aggregatorId');
	}
	potentialErrors() {
		return this.getFieldErrors('potential');
	}
	specializationErrors() {
		return this.getFieldErrors('specialization');
	}
	growthPointsErrors() {
		return this.getFieldErrors('growthPoints');
	}
	wirksamSales3mErrors() {
		return this.getFieldErrors('wirksamSales3m');
	}
	wirksamSalesErrors() {
		return this.getFieldErrors('wirksamSales');
	}
	descriptionErrors() {
		return this.getFieldErrors('description');
	}

	// Методы для получения отображаемых значений (для view режима)
	getAddressDisplayValue(): string {
		const value = this.meetsForm?.get('addressId')?.value;
		if (!value) return '';
		const option = this.addressOptions.find(opt => opt.value === value);
		return option?.label || '';
	}

	getDateDisplayValue(): string {
		const value = this.meetsForm?.get('meetDate')?.value;
		if (!value) return '';
		const date = value instanceof Date ? value : new Date(value);
		return date.toLocaleDateString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
		});
	}

	getAggregatorDisplayValue(): string {
		const value = this.meetsForm?.get('aggregatorId')?.value;
		if (!value) return '';
		const option = this.aggregatorOptions.find(opt => opt.value === value);
		return option?.label || '';
	}

	getPotentialDisplayValue(): string {
		const value = this.meetsForm?.get('potential')?.value;
		return value !== null && value !== undefined ? String(value) : '';
	}

	getSpecializationDisplayValue(): string {
		return this.meetsForm?.get('specialization')?.value || '';
	}

	getGrowthPointsDisplayValue(): string {
		return this.meetsForm?.get('growthPoints')?.value || '';
	}

	getWirksamSales3mDisplayValue(): string {
		return this.meetsForm?.get('wirksamSales3m')?.value || '';
	}

	getWirksamSalesDisplayValue(): string {
		return this.meetsForm?.get('wirksamSales')?.value || '';
	}

	getDescriptionDisplayValue(): string {
		return this.meetsForm?.get('description')?.value || '';
	}

	getFileIdsDisplayValue(): string {
		const value = this.meetsForm?.get('fileIds')?.value;
		if (!value || !Array.isArray(value) || value.length === 0) return '';
		return `Загружено файлов: ${value.length}`;
	}

	private getFieldErrors(fieldName: string): { message: string } | null {
		const control = this.meetsForm?.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) {
			return null;
		}
		if (control.hasError('required')) {
			return { message: 'Поле обязательно для заполнения' };
		}
		if (control.hasError('min')) {
			const min = control.errors['min'].min;
			return { message: `Минимальное значение: ${min}` };
		}
		if (control.hasError('minlength')) {
			const requiredLength = control.errors['minlength'].requiredLength;
			return { message: `Минимальная длина: ${requiredLength} символов` };
		}
		return { message: 'Неверное значение' };
	}

	ngOnInit(): void {
		this.initForm();
		if (this.componentProps?.id) {
			this.loadAddresses();
		}
		this.loadAggregators();
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['componentProps'] && this.componentProps?.id) {
			this.loadMeetingData(this.componentProps.id);
			this.loadAddresses();
		}
	}

	private initForm(): void {
		this.meetsForm = this.fb.group({
			addressId: [null, Validators.required],
			meetDate: [null, Validators.required],
			aggregatorId: [null, Validators.required],
			potential: [null, [Validators.required, Validators.min(0)]],
			specialization: ['', [Validators.required, Validators.minLength(1)]],
			growthPoints: ['', [Validators.required, Validators.minLength(1)]],
			wirksamSales3m: ['', [Validators.required, Validators.minLength(1)]],
			wirksamSales: ['', [Validators.required, Validators.minLength(1)]],
			description: ['', [Validators.required, Validators.minLength(1)]],
			fileIds: [null],
		});
	}

	/**
	 * Переключение в режим редактирования
	 */
	onEdit(): void {
		this.isEditMode = true;
		this.cdr.markForCheck();
	}

	/**
	 * Отмена изменений: возвращаем форму к последнему загруженному состоянию
	 */
	onCancel(): void {
		// Если есть загруженная встреча – перезагружаем её данные
		if (this.componentProps?.id) {
			this.loadMeetingData(this.componentProps.id);
		} else if (this.meetsForm) {
			// Иначе просто очищаем форму
			this.meetsForm.reset();
		}
		// Возвращаем в режим просмотра
		this.isEditMode = false;
		// Сбрасываем режимы редактирования всех полей
		this.fieldEditModes = {};
		this.cdr.markForCheck();
	}

	/**
	 * Обработка перехода поля в режим редактирования
	 */
	onFieldEditModeChange(fieldName: string, isEdit: boolean): void {
		if (isEdit) {
			// Сохраняем исходное значение при входе в режим редактирования
			const control = this.meetsForm?.get(fieldName);
			if (control) {
				this.originalValues[fieldName] = control.value;
			}
		}
		this.fieldEditModes[fieldName] = isEdit;
		this.cdr.markForCheck();
	}

	/**
	 * Отмена изменений конкретного поля
	 */
	onFieldCancel(fieldName: string): void {
		const control = this.meetsForm?.get(fieldName);
		if (control && this.originalValues[fieldName] !== undefined) {
			// Восстанавливаем исходное значение
			control.setValue(this.originalValues[fieldName], { emitEvent: false });
			control.markAsPristine();
			control.markAsUntouched();
		}
		// Возвращаем поле в режим просмотра
		this.fieldEditModes[fieldName] = false;
		delete this.originalValues[fieldName];
		this.cdr.markForCheck();
	}

	/**
	 * Проверка, находится ли поле в режиме редактирования
	 */
	isFieldInEditMode(fieldName: string): boolean {
		return !!this.fieldEditModes[fieldName];
	}

	/**
	 * Проверка, есть ли хотя бы одно поле в режиме редактирования
	 */
	hasFieldsInEditMode(): boolean {
		return Object.values(this.fieldEditModes).some(isEdit => isEdit === true);
	}

	/**
	 * Отмена изменений всех полей (общая кнопка отмены)
	 */
	onCancelAllFields(): void {
		// Отменяем изменения всех полей, которые находятся в режиме редактирования
		Object.keys(this.fieldEditModes).forEach(fieldName => {
			if (this.fieldEditModes[fieldName]) {
				this.onFieldCancel(fieldName);
			}
		});
	}

	/**
	 * Загрузка данных встречи по clientId
	 */
	private loadMeetingData(clientId: number): void {
		if (!clientId) {
			return;
		}

		this.isLoading = true;
		this.cdr.markForCheck();
		this.apollo
			.query<GetMeetingsResponse, GetMeetingsVariables>({
				query: GET_MEETINGS,
				variables: {
					filter: {
						clientIds: [clientId],
					},
				},
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data.meetings))
			.subscribe({
				next: meetings => {
					// Берем первую встречу или создаем новую
					if (meetings && meetings.length > 0) {
						const meeting = meetings[0];
						this.meetingId = meeting.id;
						this.populateForm(meeting);
					} else {
						this.meetingId = null;
						this.resetForm();
					}
					this.isLoading = false;
					this.cdr.markForCheck();
				},
				error: error => {
					this.logger.error('Ошибка загрузки встречи', error);
					this.notificationService.addToast(
						'Не удалось загрузить данные встречи',
						'error',
					);
					this.isLoading = false;
					this.cdr.markForCheck();
				},
			});
	}

	/**
	 * Заполнение формы данными встречи
	 */
	private populateForm(meeting: MeetingOutput): void {
		if (!this.meetsForm) return;

		// Маппинг полей MeetingOutput в поля формы
		// text1 -> specialization
		// text2 -> growthPoints
		// text3 -> wirksamSales3m
		// wirksam -> wirksamSales
		// aggregateId -> aggregatorId

		this.meetsForm.patchValue({
			addressId: meeting.addressId || null,
			meetDate: meeting.date ? new Date(meeting.date) : null,
			aggregatorId: meeting.aggregateId || null,
			potential: meeting.potential || null,
			specialization: meeting.text1 || '',
			growthPoints: meeting.text2 || '',
			wirksamSales3m: meeting.text3 || '',
			wirksamSales: meeting.wirksam?.toString() || '',
			description: meeting.description || '',
			fileIds: meeting.fileIds ?? null,
		});

		// Загружаем файлы, если есть
		if (meeting.fileIds && meeting.fileIds.length > 0) {
			// TODO: загрузить файлы по fileIds
		}
	}

	/**
	 * Сброс формы
	 */
	private resetForm(): void {
		if (!this.meetsForm) return;
		this.meetsForm.reset();
	}

	/**
	 * Загрузка адресов клиента
	 */
	public loadAddresses(): void {
		if (!this.componentProps?.id) return;

		// Загружаем адреса через клиента
		this.apollo
			.query<GetClientResponse>({
				query: GET_CLIENT,
				variables: { id: this.componentProps.id },
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => result.data.client),
				map(client => {
					if (!client?.addresses) return [];
					return client.addresses.map(addr => ({
						label: addr.addressString || addr.addressCustom || `Адрес ${addr.id}`,
						value: addr.id,
					}));
				}),
			)
			.subscribe({
				next: options => {
					this.addressOptions = options;
				},
				error: error => {
					this.logger.error('Ошибка загрузки адресов', error);
				},
			});
	}

	/**
	 * Загрузка агрегаторов (пользователей)
	 */
	private loadAggregators(): void {
		this.apollo
			.query<{
				users: Array<{
					id: number;
					name?: string | null;
					secondName?: string | null;
					lastName?: string | null;
				}>;
			}>({
				query: GET_USERS,
				variables: {
					filter: {
						active: true,
						showInContacts: true,
					},
				},
				fetchPolicy: 'cache-first',
			})
			.pipe(
				map(result => result.data?.users || []),
				map(users =>
					users.map(user => {
						const name = user.name || '';
						const secondName = user.secondName || '';
						const lastName = user.lastName || '';
						const fullName = [name, secondName, lastName]
							.filter(Boolean)
							.join(' ')
							.trim();
						return {
							label: fullName || `ID: ${user.id}`,
							value: user.id,
						};
					}),
				),
			)
			.subscribe({
				next: options => {
					this.aggregatorOptions = options;
				},
				error: error => {
					this.logger.error('Ошибка загрузки агрегаторов', error);
				},
			});
	}

	onSave(): void {
		// Помечаем все поля как touched, чтобы отобразить валидацию
		if (this.meetsForm) {
			Object.keys(this.meetsForm.controls).forEach(key => {
				this.meetsForm.get(key)?.markAsTouched();
			});
		}

		if (!this.meetsForm || this.meetsForm.invalid || !this.componentProps?.id) {
			return;
		}

		const formValue = this.meetsForm.value;
		const currentUser: UserState['user'] = this.userStore.user();

		if (!currentUser) {
			this.logger.error('Пользователь не найден в store');
			this.notificationService.addToast('Пользователь не авторизован', 'error');
			return;
		}

		// userId может быть null, используем id как fallback (для клиентов id = accountId)
		// Для встреч нужен userId (ID пользователя UserEntity), но если его нет, используем id
		const userId = currentUser.userId ?? currentUser.id;
		if (!userId) {
			this.logger.error('ID пользователя не найден', { currentUser });
			this.notificationService.addToast('ID пользователя не найден', 'error');
			return;
		}

		this.isLoading = true;

		const meetingId = this.meetingId;

		// Если встречи ещё нет, не создаём новую, а просим сначала создать её в другом месте
		if (!meetingId) {
			this.isLoading = false;
			this.cdr.markForCheck();
			this.notificationService.addToast(
				'Нет существующей встречи для обновления (id не найден)',
				'error',
			);
			return;
		}

		// Подготовка данных для GraphQL (только изменяемые поля для update)
		// В MeetingUpdateInput все поля опциональны, кроме id
		// id должен быть строкой (GraphQL ID тип)
		const idValue = String(meetingId);
		if (!idValue || idValue === 'null' || idValue === 'undefined') {
			this.notificationService.addToast('Неверный ID встречи', 'error');
			this.isLoading = false;
			this.cdr.markForCheck();
			return;
		}
		const updateData: Pick<MeetingUpdateInput, 'id'> & Partial<Omit<MeetingUpdateInput, 'id'>> =
			{
				id: idValue,
			};

		// Добавляем только те поля, которые имеют значения
		// addressId должен быть строкой (String в GraphQL схеме)
		// Проверяем, что addressId не пустая строка
		if (formValue.addressId && String(formValue.addressId).trim() !== '') {
			updateData.addressId = String(formValue.addressId).trim();
		}
		if (formValue.meetDate) {
			updateData.date = new Date(formValue.meetDate).toISOString().split('T')[0];
		}
		// Проверяем, что строковые поля не пустые
		if (formValue.specialization && String(formValue.specialization).trim() !== '') {
			updateData.text1 = String(formValue.specialization).trim();
		}
		if (formValue.growthPoints && String(formValue.growthPoints).trim() !== '') {
			updateData.text2 = String(formValue.growthPoints).trim();
		}
		if (formValue.wirksamSales3m && String(formValue.wirksamSales3m).trim() !== '') {
			updateData.text3 = String(formValue.wirksamSales3m).trim();
		}
		if (formValue.description && String(formValue.description).trim() !== '') {
			updateData.description = String(formValue.description).trim();
		}
		// potential должен быть числом (Int в GraphQL схеме)
		if (
			formValue.potential !== null &&
			formValue.potential !== undefined &&
			formValue.potential !== ''
		) {
			const potentialValue = Number(formValue.potential);
			if (!isNaN(potentialValue)) {
				updateData.potential = potentialValue;
			}
		}
		// wirksam должен быть числом (Int в GraphQL схеме)
		if (
			formValue.wirksamSales !== null &&
			formValue.wirksamSales !== undefined &&
			formValue.wirksamSales !== ''
		) {
			const wirksamValue = parseInt(String(formValue.wirksamSales), 10);
			if (!isNaN(wirksamValue)) {
				updateData.wirksam = wirksamValue;
			}
		}
		// aggregateId должен быть числом (Int в GraphQL схеме)
		if (
			formValue.aggregatorId !== null &&
			formValue.aggregatorId !== undefined &&
			formValue.aggregatorId !== ''
		) {
			const aggregateIdValue = Number(formValue.aggregatorId);
			if (!isNaN(aggregateIdValue)) {
				updateData.aggregateId = aggregateIdValue;
			}
		}
		if (formValue.fileIds && Array.isArray(formValue.fileIds) && formValue.fileIds.length > 0) {
			updateData.fileIds = formValue.fileIds.map((id: number | string) => Number(id));
		}

		// Удаляем все undefined значения из updateData
		Object.keys(updateData).forEach(key => {
			const typedKey = key as keyof MeetingUpdateInput;
			if (updateData[typedKey] === undefined) {
				delete updateData[typedKey];
			}
		});

		// Обновление существующей встречи
		this.apollo
			.mutate<UpdateMeetingResponse, UpdateMeetingVariables>({
				mutation: UPDATE_MEETING,
				variables: {
					input: updateData,
				},
			})
			.pipe(map(result => result.data?.updateMeeting))
			.subscribe({
				next: meeting => {
					if (meeting) {
						this.meetingId = meeting.id;
						this.notificationService.addToast('Встреча обновлена', 'ok');
						// Возвращаем в режим просмотра после успешного сохранения
						this.isEditMode = false;
					}
					this.isLoading = false;
					this.cdr.markForCheck();
				},
				error: error => {
					this.logger.error('Ошибка обновления встречи', error);
					const errorMessage =
						error.graphQLErrors?.[0]?.message ||
						error.graphQLErrors?.[0]?.extensions?.message ||
						error.networkError?.message ||
						'Не удалось обновить встречу';
					this.notificationService.addToast(errorMessage, 'error');
					this.isLoading = false;
					this.cdr.markForCheck();
				},
			});
	}
}
