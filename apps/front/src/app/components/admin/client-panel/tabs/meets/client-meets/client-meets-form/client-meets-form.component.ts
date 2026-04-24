import {
	AfterViewInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	Directive,
	EventEmitter,
	HostListener,
	inject,
	Input,
	OnChanges,
	OnDestroy,
	OnInit,
	Output,
	SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { ApolloError } from '@apollo/client/core';
import { map } from 'rxjs';
import {
	CREATE_MEETING,
	CreateMeetingResponse,
	CreateMeetingVariables,
	GET_MEETING,
	GET_MEETINGS,
	GetMeetingResponse,
	GetMeetingsResponse,
	GetMeetingsVariables,
	GetMeetingVariables,
	UPDATE_MEETING,
	UpdateMeetingResponse,
	UpdateMeetingVariables,
} from '../../meets-form.graphql';
import { MeetingCreateInput, MeetingOutput, MeetingUpdateInput } from '@common/back-gql/graphql';
import { GET_CLIENT, GetClientResponse } from '../../../../client-form/client-form.graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../../../../../core/services/logger.service';
import { FileEntity, PhotoUploadService } from '@ets/shared';
import { TruncatePipe } from '../../../../../../../shared/pipes/truncate.pipe';
import { Fancybox } from '@fancyapps/ui';
import '@fancyapps/ui/dist/fancybox/fancybox.css';
import { SelectModule } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { Textarea } from 'primeng/textarea';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { MeetsFormActionsComponent } from '../meets-form-actions.component';
import { PhotoGalleryFieldComponent } from '../../../../../../../shared/components/photo-gallery-field/photo-gallery-field.component';
import { resetInlineEditState } from '../../../../shared/inline-edit-state.helper';
import { ClientPotentialWidgetComponent } from '../../../../client-potential-widget/client-potential-widget.component';

interface SelectOption {
	label: string;
	value: number | string;
}

@Directive()
export abstract class AbstractClientMeetsForm
	implements OnInit, OnChanges, AfterViewInit, OnDestroy
{
	private readonly fb = new FormBuilder();
	private readonly apollo = inject(Apollo);
	private readonly notificationService = inject(NotificationToastService);
	private readonly logger = inject(LoggerService);
	private readonly photoUploadService = inject(PhotoUploadService);
	public readonly cdr = inject(ChangeDetectorRef);

	private _componentProps?: { id?: number };

	/**
	 * ID встречи, выбранной во внешнем списке.
	 * Если задан, форма загружает именно эту встречу (через GET_MEETING),
	 * иначе – первую встречу клиента (через GET_MEETINGS).
	 */
	@Input() meetingId: string | null = null;

	isLoading = false;
	isEditMode = false;
	// Отслеживание режима редактирования для каждого поля
	fieldEditModes: Record<string, boolean> = {};
	// Сохранение исходных значений для отката
	private originalValues: Record<string, unknown> = {};
	private clientPotentialBaseline: number | null = null;

	protected resetInlineFieldEditState(): void {
		resetInlineEditState(
			value => (this.fieldEditModes = value),
			value => (this.originalValues = value),
		);
	}

	@Input()
	set componentProps(value: { id?: number } | undefined) {
		this._componentProps = value;
		// Если есть clientId – загружаем только адреса.
		// Загрузку конкретной встречи теперь контролирует внешний компонент через @Input() meetingId.
		if (value?.id) {
			this.loadAddresses();
		} else {
			// Нет клиента – сбрасываем состояние формы и текущую встречу
			this.meetingId = null;
			this.resetForm();
		}
	}

	get componentProps(): { id?: number } | undefined {
		return this._componentProps;
	}

	@HostListener('window:beforeunload', ['$event'])
	handleBeforeUnload(event: BeforeUnloadEvent): void {
		if (this.isEditMode || this.hasFieldsInEditMode()) {
			// Стандартное предупреждение браузера при попытке покинуть страницу
			event.preventDefault();
			event.returnValue = '';
		}
	}

	// Опции для селектов
	addressOptions: SelectOption[] = [];
	aggregatorOptions: SelectOption[] = [];

	// Реактивная форма
	meetsForm!: FormGroup;

	// Файлы для отображения в режиме просмотра с fancybox
	viewModeFiles: FileEntity[] = [];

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
		// 0 здесь не используется, поэтому достаточно проверки на null/undefined/пустую строку
		if (value === null || value === undefined || value === '') return '';
		// Пока адреса не загружены, не показываем fallback с ID.
		if (!this.addressOptions?.length) return '';
		// адрес может приходить числом или строкой, поэтому сравниваем по строке
		const normalizedValue = String(value).trim();
		const option = this.addressOptions.find(opt => String(opt.value).trim() === normalizedValue);
		// если не нашли в справочнике (например, адрес уже не в списке) — показываем ID
		return option?.label || `Адрес ID: ${value}`;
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
		// 0 — валидное значение ("Не занимаются"), поэтому проверяем только null/undefined
		if (value === null || value === undefined) return '';
		// p-select может хранить value как строку, а options.value — числом, поэтому сравниваем по строковому представлению
		const option = this.aggregatorOptions.find(opt => String(opt.value) === String(value));
		// если по какой-то причине не нашли — хотя бы покажем значение
		return option?.label || `ID: ${value}`;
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

	get fileIdsControl(): FormControl {
		return this.meetsForm.get('fileIds') as FormControl;
	}

	private getFieldErrors(fieldName: string): { message: string } | null {
		const control = this.meetsForm?.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) {
			return null;
		}
		if (control.hasError('required')) {
			return { message: 'Обязательное поле' };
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

	isAggregateInvalid(): boolean {
		const control = this.meetsForm?.get('aggregate');
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	aggregateErrors() {
		return this.getFieldErrors('aggregate');
	}

	getAggregateDisplayValue(): string {
		const value = this.meetsForm?.get('aggregate')?.value;
		return value !== null && value !== undefined ? String(value) : '';
	}

	ngOnInit(): void {
		this.initForm();
		if (this.componentProps?.id) {
			this.loadAddresses();
		}
		this.loadAggregators();
	}

	ngOnChanges(changes: SimpleChanges): void {
		// При смене клиента – просто обновляем адреса
		if (changes['componentProps'] && this.componentProps?.id) {
			this.loadAddresses();
		}

		// При смене meetingId – грузим конкретную встречу
		if (changes['meetingId'] && this.meetingId) {
			const parsedId = Number(this.meetingId);
			if (!Number.isNaN(parsedId)) {
				this.loadMeetingById(parsedId);
			}
		}
	}

	private initForm(): void {
		this.meetsForm = this.fb.group({
			addressId: [null, Validators.required],
			meetDate: [null, Validators.required],
			aggregatorId: [null, Validators.required],
			aggregate: [null, [Validators.min(0)]],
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
			if (this.meetingId) {
				const parsedId = Number(this.meetingId);
				if (!Number.isNaN(parsedId)) {
					this.loadMeetingById(parsedId);
				} else {
					this.loadMeetingDataByClient(this.componentProps.id);
				}
			} else {
				this.loadMeetingDataByClient(this.componentProps.id);
			}
		} else if (this.meetsForm) {
			// Иначе просто очищаем форму
			this.meetsForm.reset();
		}
		// Возвращаем в режим просмотра
		this.isEditMode = false;
		// Сбрасываем режимы редактирования всех полей
		this.resetInlineFieldEditState();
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
	 * Загрузка данных первой встречи по clientId
	 */
	private loadMeetingDataByClient(clientId: number): void {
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
				error: (error: ApolloError) => {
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
	 * Загрузка конкретной встречи по meetingId
	 */
	private loadMeetingById(meetingId: number): void {
		if (!meetingId) {
			return;
		}

		this.isLoading = true;
		this.cdr.markForCheck();

		this.apollo
			.query<GetMeetingResponse, GetMeetingVariables>({
				query: GET_MEETING,
				variables: { id: meetingId },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data.meeting))
			.subscribe({
				next: meeting => {
					if (meeting) {
						this.meetingId = meeting.id;
						this.populateForm(meeting);
					} else {
						this.meetingId = null;
						this.resetForm();
					}
					this.isLoading = false;
					this.cdr.markForCheck();
				},
				error: (error: ApolloError) => {
					this.logger.error('Ошибка загрузки встречи по ID', error);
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
			// addressId в GraphQL может быть строкой, а в форме мы храним number (id адреса)
			addressId:
				meeting.addressId !== null && meeting.addressId !== undefined
					? Number(meeting.addressId)
					: null,
			meetDate: meeting.date ? new Date(meeting.date) : null,
			// aggregateId (aggregatorId в форме) тоже может прийти строкой → приводим к number
			aggregatorId:
				meeting.aggregateId !== null && meeting.aggregateId !== undefined
					? Number(meeting.aggregateId)
					: null,
			// остальные числовые поля – через ??, чтобы не терять 0
			aggregate: meeting.aggregate ?? null,
			potential: meeting.potential ?? null,
			// текстовые поля
			specialization: meeting.text1 ?? '',
			growthPoints: meeting.text2 ?? '',
			wirksamSales3m: meeting.text3 ?? '',
			wirksamSales: meeting.wirksam != null ? String(meeting.wirksam) : '',
			description: meeting.description ?? '',
			fileIds: meeting.fileIds ?? null,
		});

		// Загружаем файлы для отображения в режиме просмотра
		if (meeting.fileIds && meeting.fileIds.length > 0) {
			this.loadViewModeFiles(meeting.fileIds);
		} else {
			this.viewModeFiles = [];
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
					this.clientPotentialBaseline = client?.potential ?? null;
					if (!client?.addresses) return [];
					return client.addresses.map(addr => ({
						label:
							addr.addressString ||
							addr.addressCustom ||
							addr.city ||
							addr.settlement ||
							addr.region ||
							`Адрес ${addr.id}`,
						value: addr.id,
					}));
				}),
			)
			.subscribe({
				next: options => {
					this.addressOptions = options;
					this.cdr.markForCheck();
				},
				error: (error: ApolloError) => {
					this.logger.error('Ошибка загрузки адресов', error);
				},
			});
	}

	/**
	 * Загрузка агрегаторов (пользователей)
	 */
	private loadAggregators(): void {
		// Статический список вариантов агрегатчиков
		this.aggregatorOptions = [
			{ label: 'Не занимаются', value: 0 },
			{ label: 'Свой', value: 1 },
			{ label: 'Наемный', value: 2 },
			{ label: 'Возят в другие сервисы', value: 3 },
			{ label: 'Другое', value: 4 },
		];
	}

	shouldShowPotentialAgreementWidget(): boolean {
		if (!this.componentProps?.id) return false;
		const meetingPotential = this.getMeetingPotentialNumber();
		const clientPotential = this.clientPotentialBaseline;
		if (meetingPotential == null || clientPotential == null) return false;

		// Показываем согласование при повышении потенциала.
		return meetingPotential > clientPotential;
	}

	shouldAutoOpenPotentialRequestForm(): boolean {
		return this.shouldShowPotentialAgreementWidget();
	}

	private getMeetingPotentialNumber(): number | null {
		const value = this.meetsForm?.get('potential')?.value;
		if (value === null || value === undefined || value === '') return null;
		const normalized = Number(value);
		return Number.isFinite(normalized) ? normalized : null;
	}

	/**
	 * Переход в режим создания новой встречи
	 */
	onCreate(): void {
		// Переходим в режим редактирования
		this.isEditMode = true;
		// Сбрасываем форму для новой встречи
		this.resetForm();
		// Загружаем адреса, если они еще не загружены
		if (this.addressOptions.length === 0 && this.componentProps?.id) {
			this.loadAddresses();
		}
		this.cdr.markForCheck();
	}

	onSave(): void {
		// Помечаем все поля как touched, чтобы отобразить валидацию
		if (this.meetsForm) {
			Object.keys(this.meetsForm.controls).forEach(key => {
				this.meetsForm.get(key)?.markAsTouched();
			});
		}

		if (!this.meetsForm || this.meetsForm.invalid) {
			return;
		}

		// Если нет meetingId, создаем новую встречу
		if (!this.meetingId) {
			this.createMeeting();
			return;
		}

		// Иначе обновляем существующую встречу
		if (!this.componentProps?.id) {
			return;
		}

		const formValue = this.meetsForm.value;

		this.isLoading = true;

		const meetingId = this.meetingId;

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
		// aggregate должен быть числом (Int в GraphQL схеме)
		if (
			formValue.aggregate !== null &&
			formValue.aggregate !== undefined &&
			formValue.aggregate !== ''
		) {
			const aggregateValue = Number(formValue.aggregate);
			if (!isNaN(aggregateValue)) {
				updateData.aggregate = aggregateValue;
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

		// fileIds: при наличии значений отправляем массив ID,
		// при явном очищении (control dirty и значение пустое) отправляем [] чтобы удалить файлы на бэке
		const fileIdsControl = this.meetsForm.get('fileIds');
		if (formValue.fileIds && Array.isArray(formValue.fileIds) && formValue.fileIds.length > 0) {
			updateData.fileIds = formValue.fileIds.map((id: number | string) => Number(id));
		} else if (fileIdsControl?.dirty) {
			// Пользователь явно очистил файлы
			updateData.fileIds = [];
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
						// Сбрасываем режимы редактирования всех полей
						this.resetInlineFieldEditState();
						// Загружаем файлы для режима просмотра
						if (meeting.fileIds && meeting.fileIds.length > 0) {
							this.loadViewModeFiles(meeting.fileIds);
						} else {
							this.viewModeFiles = [];
						}
						// После успешного сохранения считаем форму "чистой",
						// чтобы кнопка сохранения снова стала неактивной до новых изменений.
						this.meetsForm.markAsPristine();
						this.meetsForm.markAsUntouched();
					}
					this.isLoading = false;
					this.cdr.markForCheck();
				},
				error: (error: ApolloError) => {
					this.logger.error('Ошибка обновления встречи', error);
					const errorMessage =
						error.graphQLErrors?.[0]?.message ??
						error.graphQLErrors?.[0]?.extensions?.['message'] ??
						error.networkError?.['message'] ??
						'Не удалось обновить встречу';
					this.notificationService.addToast(String(errorMessage), 'error');
					this.isLoading = false;
					this.cdr.markForCheck();
				},
			});
	}

	/**
	 * Создание новой встречи
	 */
	private createMeeting(): void {
		if (!this.componentProps?.id) {
			this.notificationService.addToast('ID клиента не найден', 'error');
			return;
		}

		const formValue = this.meetsForm.value;

		this.isLoading = true;

		// Проверяем обязательные поля
		if (!formValue.addressId || String(formValue.addressId).trim() === '') {
			this.notificationService.addToast('Адрес обязателен для заполнения', 'error');
			this.isLoading = false;
			this.cdr.markForCheck();
			return;
		}

		if (!formValue.meetDate) {
			this.notificationService.addToast('Дата встречи обязательна для заполнения', 'error');
			this.isLoading = false;
			this.cdr.markForCheck();
			return;
		}

		const createData: MeetingCreateInput = {
			clientId: this.componentProps.id,
			addressId: String(formValue.addressId).trim(),
			date: new Date(formValue.meetDate).toISOString().split('T')[0],
			dateCreate: new Date(), // Текущая дата и время создания
		};
		if (formValue.specialization && String(formValue.specialization).trim() !== '') {
			createData.text1 = String(formValue.specialization).trim();
		}
		if (formValue.growthPoints && String(formValue.growthPoints).trim() !== '') {
			createData.text2 = String(formValue.growthPoints).trim();
		}
		if (formValue.wirksamSales3m && String(formValue.wirksamSales3m).trim() !== '') {
			createData.text3 = String(formValue.wirksamSales3m).trim();
		}
		if (formValue.description && String(formValue.description).trim() !== '') {
			createData.description = String(formValue.description).trim();
		}
		if (
			formValue.potential !== null &&
			formValue.potential !== undefined &&
			formValue.potential !== ''
		) {
			const potentialValue = Number(formValue.potential);
			if (!isNaN(potentialValue)) {
				createData.potential = potentialValue;
			}
		}
		if (
			formValue.aggregate !== null &&
			formValue.aggregate !== undefined &&
			formValue.aggregate !== ''
		) {
			const aggregateValue = Number(formValue.aggregate);
			if (!isNaN(aggregateValue)) {
				createData.aggregate = aggregateValue;
			}
		}
		if (
			formValue.wirksamSales !== null &&
			formValue.wirksamSales !== undefined &&
			formValue.wirksamSales !== ''
		) {
			const wirksamValue = parseInt(String(formValue.wirksamSales), 10);
			if (!isNaN(wirksamValue)) {
				createData.wirksam = wirksamValue;
			}
		}
		if (
			formValue.aggregatorId !== null &&
			formValue.aggregatorId !== undefined &&
			formValue.aggregatorId !== ''
		) {
			const aggregateIdValue = Number(formValue.aggregatorId);
			if (!isNaN(aggregateIdValue)) {
				createData.aggregateId = aggregateIdValue;
			}
		}
		if (formValue.fileIds && Array.isArray(formValue.fileIds) && formValue.fileIds.length > 0) {
			createData.fileIds = formValue.fileIds.map((id: number | string) => Number(id));
		}

		// Создание новой встречи
		this.apollo
			.mutate<CreateMeetingResponse, CreateMeetingVariables>({
				mutation: CREATE_MEETING,
				variables: {
					input: createData,
				},
			})
			.pipe(map(result => result.data?.createMeeting))
			.subscribe({
				next: meeting => {
					if (meeting) {
						this.meetingId = meeting.id;
						this.notificationService.addToast('Встреча создана', 'ok');
						// Возвращаем в режим просмотра после успешного создания
						this.isEditMode = false;
						// Сбрасываем режимы редактирования всех полей
						this.resetInlineFieldEditState();
						// Загружаем файлы для режима просмотра
						if (meeting.fileIds && meeting.fileIds.length > 0) {
							this.loadViewModeFiles(meeting.fileIds);
						} else {
							this.viewModeFiles = [];
						}
						// Обновляем форму с данными созданной встречи
						this.populateForm(meeting);
						// После успешного создания считаем форму "чистой",
						// чтобы кнопка сохранения активировалась только при новых изменениях.
						this.meetsForm.markAsPristine();
						this.meetsForm.markAsUntouched();
					}
					this.isLoading = false;
					this.cdr.markForCheck();
				},
				error: (error: ApolloError) => {
					this.logger.error('Ошибка создания встречи', error);
					const errorMessage =
						error.graphQLErrors?.[0]?.message ??
						error.graphQLErrors?.[0]?.extensions?.['message'] ??
						error.networkError?.['message'] ??
						'Не удалось создать встречу';
					this.notificationService.addToast(String(errorMessage), 'error');
					this.isLoading = false;
					this.cdr.markForCheck();
				},
			});
	}

	/**
	 * Загрузка файлов для отображения в режиме просмотра
	 */
	private async loadViewModeFiles(fileIds: number[]): Promise<void> {
		try {
			const filesPromises = fileIds.map(id => this.photoUploadService.getFileById(id));
			const files = await Promise.all(filesPromises);
			this.viewModeFiles = files.filter((f): f is FileEntity => f !== null);
			this.cdr.markForCheck();
			// Инициализируем Fancybox после загрузки файлов
			setTimeout(() => {
				Fancybox.bind("[data-fancybox='meets-gallery']");
			}, 0);
		} catch (error: unknown) {
			this.logger.error('Ошибка загрузки файлов для просмотра', error);
			this.viewModeFiles = [];
		}
	}

	/**
	 * Получение URL изображения для отображения
	 */
	getImageUrl(file: FileEntity): string {
		if (file.previewUrl) {
			return file.previewUrl;
		}
		// Placeholder если нет previewUrl
		return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2U1ZTdlYiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM5Y2EzYWYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5ObyBJbWFnZTwvdGV4dD48L3N2Zz4=';
	}

	/**
	 * TrackBy функция для оптимизации рендеринга списка файлов
	 */
	trackByFileId(_index: number, file: FileEntity): number {
		return file.id;
	}

	ngAfterViewInit(): void {
		// Инициализируем Fancybox для галереи встреч
		Fancybox.bind("[data-fancybox='meets-gallery']");
	}

	ngOnDestroy(): void {
		Fancybox.destroy();
	}
}

@Component({
	selector: 'ets-client-meets-form',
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
		TruncatePipe,
		MeetsFormActionsComponent,
		PhotoGalleryFieldComponent,
		ClientPotentialWidgetComponent,
	],
	templateUrl: './client-meets-form.component.html',
	styleUrls: ['./client-meets-form.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientMeetsFormComponent extends AbstractClientMeetsForm implements OnInit, OnChanges {
	@Input() clientId!: number;
	@Input() override meetingId: string | null = null;
	@Output() cancelCreate = new EventEmitter<void>();

	/**
	 * Режим создания новой встречи:
	 * - форма очищается
	 * - сразу открывается в режиме редактирования
	 */
	@Input() createMode = false;

	override ngOnInit(): void {
		if (this.clientId) {
			this.componentProps = { id: this.clientId };
		}
		super.ngOnInit();

		// Для режима создания сразу открываем форму в режиме редактирования
		if (this.createMode) {
			if (this.meetsForm) {
				this.meetsForm.reset();
			}
			this.meetingId = null;
			this.isEditMode = true;
			this.resetInlineFieldEditState();
		}
	}

	override ngOnChanges(changes: SimpleChanges): void {
		if (changes['clientId'] && this.clientId) {
			this.componentProps = { id: this.clientId };
		}
		// meetingId обрабатывается базовым классом через @Input() meetingId
		super.ngOnChanges(changes);
	}

	override onCancel(): void {
		// В режиме создания отмена должна вернуть к списку встреч,
		// а не оставлять пустую невалидную форму.
		if (this.createMode) {
			this.cancelCreate.emit();
			return;
		}
		super.onCancel();
	}
}
