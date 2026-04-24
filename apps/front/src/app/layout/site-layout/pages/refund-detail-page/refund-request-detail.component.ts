import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Input, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { Apollo } from 'apollo-angular';
import { PhotoUploadService } from '@ets/shared';
import { REFUND_SITE_FILE_UPLOAD_FOLDER } from '@common/refund-file-upload.constants';
import {
	RefundRequestQualitySubtype,
	type RefundRequestAttachmentRefInput,
	type RefundRequestOutput,
	type RefundRequestQualityAttachmentsInput,
	type RefundRequestSubmitInput,
	type Scalars,
} from '@common/back-gql/graphql';
import {
	CANCEL_REFUND_REQUEST,
	CHANGE_REFUND_REQUEST_STATUS,
	GENERATE_REFUND_DOCUMENTS_BY_REQUEST_ID,
	GET_REFUND_REQUEST_CLIENT,
	GET_REFUND_REQUEST_MANAGER,
	GET_REFUND_REQUESTS,
	GET_REFUND_REQUEST_STATUSES,
	SUBMIT_REFUND_REQUEST,
} from '../../graphql';
import { AccountStore } from '../../stores';
import { environment } from '@environments/environment';
import { buildOnecKaRealizationDocumentUrl } from '@ets/shared';
import { AuthenticationService } from '../../../../core/services/authentication.service';
import { RefundChatComponent } from './refund-chat/refund-chat.component';

export type RefundRequestDetailMode = 'client' | 'manager';
type RefundRequestId = Scalars['RefundRequestId']['output'];
type DraftAttachmentGroupKey =
	| 'returnLetterAttachment'
	| 'otherAttachments'
	| 'beforeInstallationPackagePhoto'
	| 'beforeInstallationArticlePhoto'
	| 'beforeInstallationDamagePhotos'
	| 'afterInstallationVinPhoto'
	| 'afterInstallationMileagePhoto'
	| 'afterInstallationStoConclusion'
	| 'afterInstallationOrderNarad'
	| 'afterInstallationDamagePhotos'
	| 'afterInstallationRelatedComponentPhotos';

interface DraftAttachmentEntry {
	localId: string;
	file: File;
	uploadedId: string | null;
	uploading: boolean;
	error: boolean;
}

interface DraftAttachmentGroupConfig {
	key: DraftAttachmentGroupKey;
	label: string;
	required: boolean;
	multiple: boolean;
	description?: string;
}

type DraftAttachmentsState = Record<DraftAttachmentGroupKey, DraftAttachmentEntry[]>;

export interface RefundRequestDetailProps {
	uuid: string;
	mode?: RefundRequestDetailMode;
}

export interface RefundRequestDetail {
	id: RefundRequestId;
	uuid?: string | null;
	isDraft?: boolean | null;
	dateCreate?: string | null;
	documentNumber: string;
	documentDate?: string | null;
	contactFullName: string;
	reasonId?: number | null;
	statusId?: number | null;
	statusName?: string | null;
	/** Сохранённый выбор менеджера при согласовании (везти на склад или нет). */
	deliverToWarehouse?: boolean | null;
	reasonName?: string | null;
	/** Подпись для «Качество»: до/после установки; для остальных причин не заполняется. */
	qualitySubtypeLabel?: string | null;
	qualitySubtype?: RefundRequestQualitySubtype | null;
	contractorTitle?: string | null;
	realizationAuthorName?: string | null;
	/** Ref_Key реализации в 1С — ссылка в КА собирается на фронте */
	realizationOnecId?: string | null;
	products: RefundRequestProductLine[];
}

export interface RefundRequestProductLine {
	id: number;
	name: string;
	qty: number;
	price: number;
	gtd?: string | null;
}

interface RefundRequestStatusOption {
	id: number;
	name: string;
}

const DRAFT_ATTACHMENT_ACCEPT = 'image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.rar,.txt';

function createEmptyDraftAttachmentsState(): DraftAttachmentsState {
	return {
		returnLetterAttachment: [],
		otherAttachments: [],
		beforeInstallationPackagePhoto: [],
		beforeInstallationArticlePhoto: [],
		beforeInstallationDamagePhotos: [],
		afterInstallationVinPhoto: [],
		afterInstallationMileagePhoto: [],
		afterInstallationStoConclusion: [],
		afterInstallationOrderNarad: [],
		afterInstallationDamagePhotos: [],
		afterInstallationRelatedComponentPhotos: [],
	};
}

@Component({
	selector: 'ets-refund-request-detail',
	standalone: true,
	imports: [CommonModule, FormsModule, RouterLink, ButtonModule, TooltipModule, RefundChatComponent],
	template: `
		<div class="max-w-7xl mx-auto py-4">
			@if (isClientRefundFlow()) {
				<div class="mb-4">
					<a
						routerLink="/layout/profile/refunds"
						queryParamsHandling="merge"
						class="text-sm text-blue-600 hover:underline"
					>
						← К списку возвратов
					</a>
				</div>
			}

			@if (loading()) {
				<p class="text-gray-500 py-8">Загрузка заявки…</p>
			} @else if (error()) {
				<p class="text-red-600 py-8">{{ error() }}</p>
			} @else if (refund(); as r) {
				<div
					class="grid gap-6 items-stretch lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.9fr)] lg:h-[700px]"
				>
					<div
						class="rounded-xl border border-gray-200 bg-white p-6 shadow h-full min-h-0 flex flex-col overflow-hidden"
					>
						<div class="space-y-4">
							<div class="flex items-center justify-between gap-3 flex-wrap">
								<h1 class="text-xl font-semibold m-0">Заявка на возврат</h1>
								@if (mode() === 'manager' && managerAdminRefundUrl(); as adminRefundUrl) {
									<div class="flex items-center gap-2 shrink-0">
										<p-button
											type="button"
											icon="pi pi-copy"
											[rounded]="true"
											[text]="true"
											severity="primary"
											styleClass="!h-9 !w-9 shrink-0"
											pTooltip="Скопировать ссылку на заявку в админке"
											tooltipPosition="bottom"
											(onClick)="copyManagerAdminRefundLink(adminRefundUrl)"
										/>
										@if (copyAdminLinkFeedback() === 'ok') {
											<span class="text-xs text-green-600 whitespace-nowrap">Скопировано</span>
										}
										@if (copyAdminLinkFeedback() === 'err') {
											<span class="text-xs text-red-600 whitespace-nowrap">Не удалось скопировать</span>
										}
									</div>
								}
							</div>
							<dl class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
								<dt class="text-gray-500">Документ</dt>
								<dd>
									{{ r.documentNumber }}
									@if (r.documentDate) {
										{{ ' от ' }}{{ r.documentDate | date: 'dd.MM.yyyy' }}
									}
								</dd>
								<dt class="text-gray-500">Дата создания заявки</dt>
								<dd>
									{{
										r.dateCreate
											? (r.dateCreate | date: 'dd.MM.yyyy HH:mm')
											: '—'
									}}
								</dd>
								<dt class="text-gray-500">Контрагент</dt>
								<dd>{{ r.contractorTitle ?? '—' }}</dd>
								<dt class="text-gray-500">Контакт</dt>
								<dd>{{ r.contactFullName }}</dd>
								<dt class="text-gray-500">Причина</dt>
								<dd>
									@if (r.reasonName) {
										<span>{{ r.reasonName }}</span>
										@if (r.qualitySubtypeLabel) {
											<span class="text-gray-600">
												— {{ r.qualitySubtypeLabel }}
											</span>
										}
									} @else {
										—
									}
								</dd>
								<dt class="text-gray-500">Статус</dt>
								<dd>
									<span
										class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
										[class]="statusClass()"
									>
										{{ r.statusName ?? '—' }}
									</span>
								</dd>
								@if (mode() === 'manager') {
									<dt class="text-gray-500">Автор документа реализации</dt>
									<dd>{{ r.realizationAuthorName ?? '—' }}</dd>
									<dt class="text-gray-500">Реализация в 1С</dt>
									<dd>
										@if (refundKaDocumentUrl(); as kaHref) {
											<a
												[href]="kaHref"
												target="_blank"
												rel="noopener noreferrer"
												class="text-blue-600 hover:underline font-medium"
											>
												ссылка
											</a>
										} @else {
											—
										}
									</dd>
								}
							</dl>

							<div class="pt-4">
								<div class="flex flex-wrap gap-2">
									@if (!isDraftView()) {
										<button
											type="button"
											class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
											[disabled]="downloadLoading()"
											(click)="downloadDocuments()"
										>
											@if (downloadLoading()) {
												Загрузка…
											} @else {
												Скачать документы для подписи
											}
										</button>
									}
									@if (canClientCancel()) {
										<button
											type="button"
											class="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
											[disabled]="actionLoading()"
											(click)="cancelRefund()"
										>
											@if (actionLoading()) {
												Отмена…
											} @else {
												Отменить заявку
											}
										</button>
									}
								</div>
								@if (downloadError() && !isDraftView()) {
									<p class="mt-2 text-red-600 text-sm">{{ downloadError() }}</p>
								}
								@if (actionError() && !isDraftView()) {
									<p class="mt-2 text-red-600 text-sm">{{ actionError() }}</p>
								}
							</div>
						</div>

						<div class="mt-4 flex-1 min-h-0 flex flex-col">
							@if (r.products.length > 0) {
								<div
									class="flex-1 min-h-0 overflow-auto rounded border border-gray-200"
								>
									<table class="min-w-full text-sm">
										<thead
											class="bg-gray-100 text-left text-xs font-medium text-gray-600 sticky top-0"
										>
											<tr>
												<th class="px-3 py-2">Артикул</th>
												<th class="px-3 py-2">Наименование</th>
												<th class="px-3 py-2">Кол-во</th>
												<th class="px-3 py-2">Цена</th>
												<th class="px-3 py-2">ГТД</th>
											</tr>
										</thead>
										<tbody class="divide-y divide-gray-100 bg-white">
											@for (p of r.products; track p.id) {
												<tr>
													<td class="px-3 py-2">{{ '—' }}</td>
													<td class="px-3 py-2">{{ p.name }}</td>
													<td class="px-3 py-2">{{ p.qty }}</td>
													<td class="px-3 py-2">{{ p.price }}</td>
													<td class="px-3 py-2">{{ p.gtd ?? '—' }}</td>
												</tr>
											}
										</tbody>
									</table>
								</div>
							} @else {
								<div
									class="flex-1 rounded border border-dashed border-gray-200 bg-gray-50 flex items-center justify-center text-sm text-gray-500"
								>
									Нет товаров в заявке
								</div>
							}
						</div>
						@if (showManagerStatusPanel()) {
							<div class="mt-4 flex shrink-0 flex-wrap items-center gap-2">
								<select
									class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 disabled:opacity-50"
									[disabled]="statusesLoading() || actionLoading()"
									[ngModel]="selectedManagerStatusId()"
									(ngModelChange)="onManagerStatusChange($event)"
								>
									@for (status of statusOptions(); track status.id) {
										<option [ngValue]="status.id">{{ status.name }}</option>
									}
								</select>
								@if (selectedStatusRequiresDeliverToWarehouse()) {
									<div class="flex flex-col gap-1 min-w-[14rem]">
										<label
											class="text-xs font-medium text-gray-600"
											for="refund-deliver-logistics-select"
										>
											Логистика возврата
											<span class="text-red-600">*</span>
										</label>
										<select
											id="refund-deliver-logistics-select"
											class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 disabled:opacity-50"
											[disabled]="actionLoading()"
											[ngModel]="selectedDeliverToWarehouse()"
											(ngModelChange)="onDeliverToWarehouseChange($event)"
										>
											<option [ngValue]="null" disabled>
												Выберите: везти товар на склад или нет
											</option>
											<option [ngValue]="true">Везти товар на склад</option>
											<option [ngValue]="false">Не везти</option>
										</select>
									</div>
								}
								<button
									type="button"
									class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
									[disabled]="!canManagerChangeStatus()"
									(click)="changeStatus()"
								>
									@if (actionLoading()) {
										Сохранение…
									} @else {
										Сменить статус
									}
								</button>
							</div>
						}
						@if (
							showManagerStatusPanel() &&
							selectedStatusRequiresDeliverToWarehouse() &&
							selectedDeliverToWarehouse() === null
						) {
							<p class="mt-2 text-red-600 text-sm">
								Укажите логистику: «Везти товар на склад» или «Не везти».
							</p>
						}
					</div>

					<div class="h-full min-h-0 flex flex-col">
						<div class="flex-1 min-h-0">
							<ets-refund-chat
								[refundRequestId]="r.id"
								[mode]="mode()"
								[draftMode]="isDraftView()"
								[locked]="isChatLocked()"
								[draftAttachmentGroups]="draftAttachmentGroups()"
								[draftAttachmentsState]="draftAttachments()"
								[draftAttachmentAccept]="draftAttachmentAccept"
								[draftSubmitLoading]="actionLoading()"
								[draftSubmitError]="isDraftView() ? actionError() : null"
								[draftDownloadDocumentsLoading]="downloadLoading()"
								[draftDownloadDocumentsError]="isDraftView() ? downloadError() : null"
								(draftFilesSelected)="onDraftFilesSelected($event.groupKey, $event.event)"
								(draftAttachmentRemoved)="removeDraftAttachment($event.groupKey, $event.localId)"
								(draftSubmitRequested)="submitDraftRefund()"
								(draftDownloadDocumentsRequested)="downloadDocuments()"
							/>
						</div>
					</div>
				</div>
			} @else {
				<p class="text-gray-500 py-8">Заявка не найдена.</p>
			}
		</div>
	`,
})
export class RefundRequestDetailComponent {
	private readonly apollo = inject(Apollo);
	private readonly authService = inject(AuthenticationService);
	private readonly destroyRef = inject(DestroyRef);
	private readonly accountStore = inject(AccountStore, { optional: true });
	private readonly uploadService = inject(PhotoUploadService);

	private copyAdminLinkFeedbackTimer: ReturnType<typeof setTimeout> | null = null;
	private draftAttachmentCounter = 0;

	private readonly _uuid = signal<string | null>(null);
	private lastLoadedKey: string | null = null;
	readonly mode = signal<RefundRequestDetailMode>('client');

	/**
	 * Клиентский UX карточки: ЛК (`/layout/profile/refunds`) — в том числе когда сотрудник зашёл под аккаунтом клиента
	 * (запросы GraphQL с выбранным аккаунтом). Черновик, submit и отмена заявки рассчитаны на этот режим, не на `mode === 'manager'`.
	 */
	readonly isClientRefundFlow = computed(() => this.mode() === 'client');

	readonly refund = signal<RefundRequestDetail | null>(null);
	/** Короткая подсказка после копирования ссылки на админку (только manager). */
	readonly copyAdminLinkFeedback = signal<'ok' | 'err' | null>(null);
	readonly loading = signal(true);
	readonly error = signal<string | null>(null);
	readonly downloadLoading = signal(false);
	readonly downloadError = signal<string | null>(null);
	readonly actionLoading = signal(false);
	readonly actionError = signal<string | null>(null);
	readonly statusOptions = signal<RefundRequestStatusOption[]>([]);
	readonly statusesLoading = signal(false);
	readonly selectedManagerStatusId = signal<number | null>(null);
	readonly selectedDeliverToWarehouse = signal<boolean | null>(null);
	readonly draftAttachments = signal<DraftAttachmentsState>(createEmptyDraftAttachmentsState());
	readonly draftAttachmentAccept = DRAFT_ATTACHMENT_ACCEPT;

	@ViewChild(RefundChatComponent) private refundChat?: RefundChatComponent;

	@Input() set componentProps(value: RefundRequestDetailProps | undefined) {
		const uuid = value?.uuid?.trim() ?? '';
		this.mode.set(value?.mode ?? 'client');
		if (this.mode() === 'manager' && this.statusOptions().length === 0) {
			this.loadStatuses();
		}
		if (!uuid) {
			this.loading.set(false);
			this.error.set('Некорректная ссылка на заявку');
			this.refund.set(null);
			this._uuid.set(null);
			return;
		}
		this._uuid.set(uuid);
		this.tryLoadRefund();
	}

	readonly statusClass = computed(() => {
		const r = this.refund();
		if (!r) return 'bg-gray-100 text-gray-800';
		const id = r.statusId;
		if (id === 1) return 'bg-blue-100 text-blue-800';
		if (id === 3 || id === 5 || id === 6 || id === 7) return 'bg-green-100 text-green-800';
		return 'bg-gray-100 text-gray-800';
	});

	readonly canClientCancel = computed(() => {
		const statusId = this.refund()?.statusId;
		if (!this.isClientRefundFlow() || statusId == null) return false;
		return ![3, 5, 6, 7].includes(statusId);
	});

	readonly isDraftView = computed(() => {
		const refund = this.refund();
		if (!refund || !this.isClientRefundFlow()) {
			return false;
		}
		return Boolean(refund.isDraft ?? (refund.statusId === 1));
	});

	readonly isChatLocked = computed(() => {
		const statusId = this.refund()?.statusId;
		if (statusId == null) {
			return false;
		}
		return [3, 5, 6, 7].includes(statusId);
	});

	readonly draftAttachmentGroups = computed<DraftAttachmentGroupConfig[]>(() => {
		const refund = this.refund();
		if (!refund || !this.isDraftView()) {
			return [];
		}

		const groups: DraftAttachmentGroupConfig[] = [
			{
				key: 'returnLetterAttachment',
				label: 'Письмо на возврат',
				required: true,
				multiple: false,
				description: 'Подпишите и приложите основной документ для отправки заявки.',
			},
		];

		if (refund.reasonId === 2) {
			if (refund.qualitySubtype === RefundRequestQualitySubtype.BeforeInstallation) {
				groups.push(
					{
						key: 'beforeInstallationPackagePhoto',
						label: 'Фото упаковки детали с этикеткой',
						required: true,
						multiple: true,
					},
					{
						key: 'beforeInstallationArticlePhoto',
						label: 'Фото детали с нанесённым артикулом',
						required: true,
						multiple: true,
					},
					{
						key: 'beforeInstallationDamagePhotos',
						label: 'Фото повреждений детали',
						required: true,
						multiple: true,
					},
				);
			}

			if (refund.qualitySubtype === RefundRequestQualitySubtype.AfterInstallation) {
				groups.push(
					{
						key: 'afterInstallationDamagePhotos',
						label: 'Фото повреждений',
						required: true,
						multiple: true,
					},
					{
						key: 'afterInstallationVinPhoto',
						label: 'Фото VIN автомобиля',
						required: false,
						multiple: true,
					},
					{
						key: 'afterInstallationMileagePhoto',
						label: 'Фото пробега автомобиля',
						required: false,
						multiple: true,
					},
					{
						key: 'afterInstallationStoConclusion',
						label: 'Заключение СТО о неисправности',
						required: false,
						multiple: true,
					},
					{
						key: 'afterInstallationOrderNarad',
						label: 'Заказ-наряд на установку',
						required: false,
						multiple: true,
					},
					{
						key: 'afterInstallationRelatedComponentPhotos',
						label: 'Фото повреждений сопряжённых компонентов',
						required: false,
						multiple: true,
					},
				);
			}
		}

		groups.push({
			key: 'otherAttachments',
			label: 'Дополнительные вложения',
			required: false,
			multiple: true,
		});

		return groups;
	});

	/** Панель смены статуса скрыта для «Отменена» (id = 3, см. RefundRequestService.CANCELLED_STATUS_ID). */
	readonly showManagerStatusPanel = computed(() => {
		if (this.mode() !== 'manager') return false;
		return (this.refund()?.statusId ?? null) !== 3;
	});

	readonly canManagerChangeStatus = computed(() => {
		if (this.mode() !== 'manager' || this.actionLoading()) return false;
		if ((this.refund()?.statusId ?? null) === 3) return false;
		const currentStatusId = this.refund()?.statusId ?? null;
		const selected = this.selectedManagerStatusId();
		if (selected == null || selected === currentStatusId) {
			return false;
		}
		if (this.selectedStatusRequiresDeliverToWarehouse()) {
			return this.selectedDeliverToWarehouse() != null;
		}
		return true;
	});

	readonly selectedStatusRequiresDeliverToWarehouse = computed(() => {
		const selectedStatusId = this.selectedManagerStatusId();
		if (selectedStatusId == null) {
			return false;
		}
		const selectedStatus = this.statusOptions().find(item => item.id === selectedStatusId);
		return this.refundStatusNameRequiresDeliverToWarehouse(selectedStatus?.name);
	});

	/** Ссылка в тонкий клиент КА на документ реализации (как в форме прайс-листа). */
	readonly refundKaDocumentUrl = computed(() =>
		buildOnecKaRealizationDocumentUrl(
			this.refund()?.realizationOnecId ?? null,
			environment.onecKaWwwBaseUrl,
		),
	);

	/**
	 * Публичная ссылка на карточку заявки в админке (`/layout/admin/refund-requests/:uuid`).
	 * База — `environment.host` (в проде `https://api.etsgroup.ru`).
	 */
	readonly managerAdminRefundUrl = computed((): string | null => {
		if (this.mode() !== 'manager') {
			return null;
		}
		const uuid = (this._uuid() ?? this.refund()?.uuid ?? '').trim();
		if (!uuid) {
			return null;
		}
		const base = environment.host.replace(/\/$/, '');
		return `${base}/layout/admin/refund-requests/${uuid}`;
	});

	constructor() {
		effect(() => {
			const uuid = this._uuid();
			const accountId = this.accountStore?.accountId() ?? null;
			if (!uuid) {
				return;
			}
			if (this.isClientRefundFlow() && accountId == null) {
				return;
			}
			this.tryLoadRefund();
		});

		this.destroyRef.onDestroy(() => {
			if (this.copyAdminLinkFeedbackTimer !== null) {
				clearTimeout(this.copyAdminLinkFeedbackTimer);
				this.copyAdminLinkFeedbackTimer = null;
			}
		});
	}

	async copyManagerAdminRefundLink(url: string): Promise<void> {
		try {
			await navigator.clipboard.writeText(url);
			this.copyAdminLinkFeedback.set('ok');
		} catch {
			this.copyAdminLinkFeedback.set('err');
		}
		if (this.copyAdminLinkFeedbackTimer !== null) {
			clearTimeout(this.copyAdminLinkFeedbackTimer);
		}
		this.copyAdminLinkFeedbackTimer = setTimeout(() => {
			this.copyAdminLinkFeedback.set(null);
			this.copyAdminLinkFeedbackTimer = null;
		}, 2500);
	}

	private tryLoadRefund(): void {
		const uuid = this._uuid();
		const accountId = this.accountStore?.accountId() ?? null;
		if (!uuid) {
			return;
		}
		if (this.isClientRefundFlow() && accountId == null) {
			return;
		}

		const loadKey = `${uuid}:${accountId ?? 'no-account'}:${this.mode()}`;
		if (this.lastLoadedKey === loadKey) {
			return;
		}

		this.lastLoadedKey = loadKey;
		this.load(uuid);
	}

	private load(uuid: string): void {
		this.loading.set(true);
		this.error.set(null);
		this.refund.set(null);
		this.apollo
			.watchQuery<{ refundRequest: RefundRequestOutput | null }>({
				query:
					this.mode() === 'manager'
						? GET_REFUND_REQUEST_MANAGER
						: GET_REFUND_REQUEST_CLIENT,
				variables: { uuid },
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					this.loading.set(false);
					const data = res.data?.refundRequest;
					const mapped = data ? this.mapRefund(data) : null;
					const previousRefundId = this.refund()?.id ?? null;
					if (previousRefundId !== mapped?.id || !mapped?.isDraft) {
						this.resetDraftAttachments();
					}
					this.refund.set(mapped);
					this.selectedManagerStatusId.set(mapped?.statusId ?? null);
					this.selectedDeliverToWarehouse.set(mapped?.deliverToWarehouse ?? null);
				},
				error: err => {
					this.loading.set(false);
					this.error.set(err?.message ?? 'Ошибка загрузки заявки');
				},
			});
	}

	private loadStatuses(): void {
		this.statusesLoading.set(true);
		this.apollo
			.query<{ refundRequestStatuses: RefundRequestStatusOption[] }>({
				query: GET_REFUND_REQUEST_STATUSES,
				fetchPolicy: 'network-only',
			})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					this.statusOptions.set(res.data?.refundRequestStatuses ?? []);
					this.statusesLoading.set(false);
				},
				error: () => {
					this.statusOptions.set([]);
					this.statusesLoading.set(false);
				},
			});
	}

	async onDraftFilesSelected(groupKey: DraftAttachmentGroupKey | string, event: Event): Promise<void> {
		if (!this.isDraftView()) {
			return;
		}

		const input = event.target as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		input.value = '';
		if (!files.length) {
			return;
		}

		const group = this.draftAttachmentGroups().find(item => item.key === groupKey);
		if (!group) {
			return;
		}
		const normalizedGroupKey = group.key;

		const pickedFiles = group.multiple ? files : files.slice(0, 1);
		const entries: DraftAttachmentEntry[] = pickedFiles.map(file => ({
			localId: this.nextDraftAttachmentLocalId(),
			file,
			uploadedId: null,
			uploading: true,
			error: false,
		}));

		this.draftAttachments.update(state => ({
			...state,
			[normalizedGroupKey]: group.multiple
				? [...state[normalizedGroupKey], ...entries]
				: entries,
		}));

		for (const entry of entries) {
			const result = await this.uploadService.uploadFile(entry.file, REFUND_SITE_FILE_UPLOAD_FOLDER);
			this.updateDraftAttachmentEntry(normalizedGroupKey, entry.localId, current => ({
				...current,
				uploadedId: result?.id != null ? String(result.id) : null,
				uploading: false,
				error: !result,
			}));
		}
	}

	removeDraftAttachment(groupKey: DraftAttachmentGroupKey | string, localId: string): void {
		this.draftAttachments.update(state => ({
			...state,
			[groupKey]: (state[groupKey as DraftAttachmentGroupKey] ?? []).filter(
				item => item.localId !== localId,
			),
		}));
	}

	submitDraftRefund(): void {
		const refund = this.refund();
		if (!refund || !this.isDraftView()) {
			return;
		}

		const input = this.buildDraftSubmitInput(refund);
		if (!input) {
			return;
		}

		const uuid = (refund.uuid ?? this._uuid() ?? '').trim();
		this.actionError.set(null);
		this.actionLoading.set(true);
		this.apollo
			.mutate<{ submitRefundRequest: RefundRequestOutput }>({
				mutation: SUBMIT_REFUND_REQUEST,
				variables: { input },
				refetchQueries: [
					...(uuid
						? [
								{
									query: GET_REFUND_REQUEST_CLIENT,
									variables: { uuid },
								},
							]
						: []),
					{
						query: GET_REFUND_REQUESTS,
						variables: {
							filter: {
								isMy: true,
							},
						},
					},
				],
				awaitRefetchQueries: true,
			})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					const updated = res.data?.submitRefundRequest;
					this.actionLoading.set(false);
					if (updated) {
						const current = this.refund();
						this.refund.set(
							current
								? {
										...current,
										statusId: updated.status?.id ?? updated.statusId ?? current.statusId,
										statusName: updated.status?.name ?? current.statusName,
										deliverToWarehouse:
											updated.deliverToWarehouse ?? current.deliverToWarehouse ?? null,
										isDraft: updated.isDraft,
									}
								: this.mapRefund(updated),
						);
						this.selectedManagerStatusId.set(updated.status?.id ?? updated.statusId ?? null);
						this.selectedDeliverToWarehouse.set(updated.deliverToWarehouse ?? null);
					}
					this.resetDraftAttachments();
					setTimeout(() => this.refundChat?.loadMessages(), 0);
				},
				error: err => {
					this.actionLoading.set(false);
					this.actionError.set(
						err?.message ?? 'Не удалось отправить заявку на рассмотрение',
					);
				},
			});
	}

	downloadDocuments(): void {
		const r = this.refund();
		if (!r?.id) return;
		this.downloadError.set(null);
		this.downloadLoading.set(true);
		this.apollo
			.mutate<{ generateRefundDocumentsByRequestId: { downloadUrl: string } }>({
				mutation: GENERATE_REFUND_DOCUMENTS_BY_REQUEST_ID,
				variables: { refundRequestId: r.id },
			})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					this.downloadLoading.set(false);
					const url = res.data?.generateRefundDocumentsByRequestId?.downloadUrl;
					if (!url) return;
					const base = (environment.apiUrl ?? '').replace(/\/$/, '');
					const fullUrl = base + (url.startsWith('/') ? url : `/${url}`);
					const token = this.authService.getAccessToken();
					fetch(fullUrl, {
						headers: token ? { Authorization: `Bearer ${token}` } : {},
						credentials: 'include',
					})
						.then(resp =>
							resp.ok ? resp.blob() : Promise.reject(new Error('Download failed')),
						)
						.then(blob => {
							const u = URL.createObjectURL(blob);
							const a = document.createElement('a');
							a.href = u;
							a.download = 'Документы_возврат.zip';
							a.click();
							URL.revokeObjectURL(u);
						})
						.catch(() => this.downloadError.set('Не удалось скачать файл'));
				},
				error: err => {
					this.downloadLoading.set(false);
					this.downloadError.set(err?.message ?? 'Ошибка генерации документов');
				},
			});
	}

	cancelRefund(): void {
		const r = this.refund();
		if (!r?.id || !this.canClientCancel()) return;
		if (!confirm('Отменить заявку на возврат?')) return;

		const uuid = (r.uuid ?? this._uuid() ?? '').trim();
		this.actionError.set(null);
		this.actionLoading.set(true);
		this.apollo
			.mutate<{ cancelRefundRequest: RefundRequestOutput }>({
				mutation: CANCEL_REFUND_REQUEST,
				variables: { refundRequestId: r.id },
				refetchQueries: [
					...(uuid
						? [
								{
									query: GET_REFUND_REQUEST_CLIENT,
									variables: { uuid },
								},
							]
						: []),
					{
						query: GET_REFUND_REQUESTS,
						variables: {
							filter: {
								isMy: true,
							},
						},
					},
				],
				awaitRefetchQueries: true,
			})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					const updated = res.data?.cancelRefundRequest;
					this.actionLoading.set(false);
					const current = this.refund();
					if (updated && current) {
						this.refund.set({
							...current,
							statusId: updated.status?.id ?? updated.statusId ?? current.statusId,
							statusName: updated.status?.name ?? current.statusName,
							deliverToWarehouse: updated.deliverToWarehouse ?? null,
						});
						this.selectedManagerStatusId.set(
							updated.status?.id ?? updated.statusId ?? current.statusId ?? null,
						);
						this.selectedDeliverToWarehouse.set(updated.deliverToWarehouse ?? null);
					}
				},
				error: err => {
					this.actionLoading.set(false);
					this.actionError.set(err?.message ?? 'Не удалось отменить заявку');
				},
			});
	}

	changeStatus(): void {
		const r = this.refund();
		const statusId = this.selectedManagerStatusId();
		if (!r?.id || statusId == null || !this.canManagerChangeStatus()) return;
		const deliverToWarehouse = this.selectedStatusRequiresDeliverToWarehouse()
			? this.selectedDeliverToWarehouse()
			: null;
		if (this.selectedStatusRequiresDeliverToWarehouse() && deliverToWarehouse == null) {
			this.actionError.set('Укажите логистику: «Везти товар на склад» или «Не везти».');
			return;
		}

		this.actionError.set(null);
		this.actionLoading.set(true);
		this.apollo
			.mutate<{ changeRefundRequestStatus: RefundRequestOutput }>({
				mutation: CHANGE_REFUND_REQUEST_STATUS,
				variables: {
					refundRequestId: r.id,
					statusId,
					deliverToWarehouse:
						deliverToWarehouse == null ? undefined : Boolean(deliverToWarehouse),
				},
			})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					const updated = res.data?.changeRefundRequestStatus;
					this.actionLoading.set(false);
					const current = this.refund();
					if (updated && current) {
						this.refund.set({
							...current,
							statusId: updated.status?.id ?? updated.statusId ?? current.statusId,
							statusName: updated.status?.name ?? current.statusName,
							deliverToWarehouse: updated.deliverToWarehouse ?? null,
						});
						this.selectedManagerStatusId.set(
							updated.status?.id ?? updated.statusId ?? current.statusId ?? null,
						);
						this.selectedDeliverToWarehouse.set(updated.deliverToWarehouse ?? null);
					}
				},
				error: err => {
					this.actionLoading.set(false);
					this.actionError.set(err?.message ?? 'Не удалось изменить статус');
				},
			});
	}

	private buildDraftSubmitInput(refund: RefundRequestDetail): RefundRequestSubmitInput | null {
		if (this.hasDraftUploadsInProgress()) {
			this.actionError.set('Дождитесь завершения загрузки всех выбранных файлов.');
			return null;
		}

		if (this.hasDraftUploadErrors()) {
			this.actionError.set(
				'Удалите файлы с ошибкой загрузки или выберите их заново перед отправкой заявки.',
			);
			return null;
		}

		const missingRequiredGroup = this.draftAttachmentGroups().find(
			group => group.required && this.getDraftAttachmentRefs(group.key).length === 0,
		);
		if (missingRequiredGroup) {
			this.actionError.set(`Добавьте обязательное вложение: ${missingRequiredGroup.label}.`);
			return null;
		}

		const returnLetterAttachment = this.getDraftAttachmentRefs('returnLetterAttachment')[0];
		if (!returnLetterAttachment) {
			this.actionError.set('Приложите письмо на возврат.');
			return null;
		}

		return {
			refundRequestId: refund.id,
			returnLetterAttachment,
			otherAttachments: this.toOptionalAttachmentRefs('otherAttachments'),
			qualityAttachments: this.buildDraftQualityAttachments(refund),
		};
	}

	private buildDraftQualityAttachments(
		refund: RefundRequestDetail,
	): RefundRequestQualityAttachmentsInput | undefined {
		if (refund.reasonId !== 2) {
			return undefined;
		}

		const payload: RefundRequestQualityAttachmentsInput = {};
		if (refund.qualitySubtype === RefundRequestQualitySubtype.BeforeInstallation) {
			payload.beforeInstallationPackagePhoto = this.toOptionalAttachmentRefs(
				'beforeInstallationPackagePhoto',
			);
			payload.beforeInstallationArticlePhoto = this.toOptionalAttachmentRefs(
				'beforeInstallationArticlePhoto',
			);
			payload.beforeInstallationDamagePhotos = this.toOptionalAttachmentRefs(
				'beforeInstallationDamagePhotos',
			);
		}

		if (refund.qualitySubtype === RefundRequestQualitySubtype.AfterInstallation) {
			payload.afterInstallationDamagePhotos = this.toOptionalAttachmentRefs(
				'afterInstallationDamagePhotos',
			);
			payload.afterInstallationVinPhoto =
				this.toOptionalAttachmentRefs('afterInstallationVinPhoto');
			payload.afterInstallationMileagePhoto = this.toOptionalAttachmentRefs(
				'afterInstallationMileagePhoto',
			);
			payload.afterInstallationStoConclusion = this.toOptionalAttachmentRefs(
				'afterInstallationStoConclusion',
			);
			payload.afterInstallationOrderNarad = this.toOptionalAttachmentRefs(
				'afterInstallationOrderNarad',
			);
			payload.afterInstallationRelatedComponentPhotos = this.toOptionalAttachmentRefs(
				'afterInstallationRelatedComponentPhotos',
			);
		}

		return Object.values(payload).some(value => (value?.length ?? 0) > 0) ? payload : undefined;
	}

	private toOptionalAttachmentRefs(
		groupKey: DraftAttachmentGroupKey,
	): RefundRequestAttachmentRefInput[] | undefined {
		const refs = this.getDraftAttachmentRefs(groupKey);
		return refs.length > 0 ? refs : undefined;
	}

	private getDraftAttachmentRefs(groupKey: DraftAttachmentGroupKey): RefundRequestAttachmentRefInput[] {
		return this.draftAttachments()[groupKey]
			.filter(item => !item.uploading && !item.error && Boolean(item.uploadedId))
			.map(item => ({
				id: item.uploadedId as string,
				fileName: item.file.name,
			}));
	}

	private hasDraftUploadsInProgress(): boolean {
		return Object.values(this.draftAttachments()).some(group =>
			group.some(item => item.uploading),
		);
	}

	private hasDraftUploadErrors(): boolean {
		return Object.values(this.draftAttachments()).some(group => group.some(item => item.error));
	}

	private updateDraftAttachmentEntry(
		groupKey: DraftAttachmentGroupKey,
		localId: string,
		mapper: (entry: DraftAttachmentEntry) => DraftAttachmentEntry,
	): void {
		this.draftAttachments.update(state => ({
			...state,
			[groupKey]: state[groupKey].map(entry =>
				entry.localId === localId ? mapper(entry) : entry,
			),
		}));
	}

	private resetDraftAttachments(): void {
		this.draftAttachments.set(createEmptyDraftAttachmentsState());
	}

	private nextDraftAttachmentLocalId(): string {
		this.draftAttachmentCounter += 1;
		return `draft-file-${this.draftAttachmentCounter}`;
	}

	private mapRefund(item: RefundRequestOutput): RefundRequestDetail {
		return {
			id: item.id,
			uuid: item.uuid ?? null,
			isDraft: item.isDraft ?? null,
			dateCreate: item.dateCreate ?? null,
			documentNumber: item.documentNumber,
			documentDate: item.documentDate ?? null,
			contactFullName: item.contactFullName,
			reasonId: item.reason?.id ?? item.reasonId ?? null,
			statusId: item.status?.id ?? item.statusId ?? null,
			statusName: item.status?.name ?? null,
			deliverToWarehouse: item.deliverToWarehouse ?? null,
			reasonName: item.reason?.name ?? null,
			qualitySubtypeLabel: this.refundQualitySubtypeDetailLabel(item.qualitySubtype),
			qualitySubtype: item.qualitySubtype ?? null,
			contractorTitle: item.contractor?.title ?? null,
			realizationAuthorName:
				item.realizationAuthor?.fullName ?? item.realizationAuthor?.shortName ?? null,
			realizationOnecId: item.realizationOnecId ?? null,
			products: (item.products ?? []).map(product => ({
				id: product.id,
				name: product.nameFromDocument,
				qty: product.qty,
				price: product.priceFromDocument,
				gtd: product.gtd ?? null,
			})),
		};
	}

	private refundQualitySubtypeDetailLabel(
		v: RefundRequestQualitySubtype | null | undefined,
	): string | null {
		if (v === RefundRequestQualitySubtype.BeforeInstallation) {
			return 'до установки';
		}
		if (v === RefundRequestQualitySubtype.AfterInstallation) {
			return 'после установки';
		}
		return null;
	}

	onDeliverToWarehouseChange(value: boolean | null): void {
		this.selectedDeliverToWarehouse.set(value == null ? null : Boolean(value));
	}

	onManagerStatusChange(value: number | null): void {
		this.selectedManagerStatusId.set(value == null ? null : Number(value));
		this.selectedDeliverToWarehouse.set(null);
	}

	private refundStatusNameRequiresDeliverToWarehouse(
		statusName: string | null | undefined,
	): boolean {
		const n = (statusName ?? '').toLowerCase().trim();
		if (!n) {
			return false;
		}
		if (n.includes('не согласован') || n.includes('несогласован')) {
			return false;
		}
		if (n.includes('отклон')) {
			return false;
		}
		if (n.includes('частично согласован')) {
			return true;
		}
		if (n.includes('предварительно согласован')) {
			return true;
		}
		if (n.includes('согласован')) {
			return true;
		}
		return false;
	}
}
