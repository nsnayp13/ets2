import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Input, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import {
	RefundRequestQualitySubtype,
	type RefundRequestOutput,
	type Scalars,
} from '@common/back-gql/graphql';
import {
	CANCEL_REFUND_REQUEST,
	CHANGE_REFUND_REQUEST_STATUS,
	GENERATE_REFUND_DOCUMENTS_BY_REQUEST_ID,
	GET_REFUND_REQUEST_CLIENT,
	GET_REFUND_REQUEST_MANAGER,
	GET_REFUND_REQUEST_STATUSES,
} from '../../graphql';
import { AccountStore } from '../../stores';
import { environment } from '@environments/environment';
import { buildOnecKaRealizationDocumentUrl } from '@ets/shared';
import { AuthenticationService } from '../../../../core/services/authentication.service';
import { RefundChatComponent } from './refund-chat/refund-chat.component';

export type RefundRequestDetailMode = 'client' | 'manager';
type RefundRequestId = Scalars['RefundRequestId']['output'];

export interface RefundRequestDetailProps {
	uuid: string;
	mode?: RefundRequestDetailMode;
}

export interface RefundRequestDetail {
	id: RefundRequestId;
	uuid?: string | null;
	dateCreate?: string | null;
	documentNumber: string;
	documentDate?: string | null;
	contactFullName: string;
	statusId?: number | null;
	statusName?: string | null;
	/** Сохранённый выбор менеджера при согласовании (везти на склад или нет). */
	deliverToWarehouse?: boolean | null;
	reasonName?: string | null;
	/** Подпись для «Качество»: до/после установки; для остальных причин не заполняется. */
	qualitySubtypeLabel?: string | null;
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

@Component({
	selector: 'ets-refund-request-detail',
	standalone: true,
	imports: [CommonModule, FormsModule, RouterLink, RefundChatComponent],
	template: `
		<div class="max-w-7xl mx-auto py-4">
			@if (mode() === 'client') {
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
							<h1 class="text-xl font-semibold">Заявка на возврат</h1>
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
									@if (mode() === 'client' && canClientCancel()) {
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
								@if (downloadError()) {
									<p class="mt-2 text-red-600 text-sm">{{ downloadError() }}</p>
								}
								@if (actionError()) {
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
							<div class="mt-4 flex flex-shrink-0 flex-wrap items-center gap-2">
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

					<div class="h-full min-h-0">
						<ets-refund-chat [refundRequestId]="r.id" [mode]="mode()" />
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

	private readonly _uuid = signal<string | null>(null);
	private lastLoadedKey: string | null = null;
	readonly mode = signal<RefundRequestDetailMode>('client');

	readonly refund = signal<RefundRequestDetail | null>(null);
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
		if (this.mode() !== 'client' || statusId == null) return false;
		return ![3, 5, 6, 7].includes(statusId);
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

	constructor() {
		effect(() => {
			const uuid = this._uuid();
			const accountId = this.accountStore?.accountId() ?? null;
			if (!uuid) {
				return;
			}
			if (this.mode() === 'client' && accountId == null) {
				return;
			}
			this.tryLoadRefund();
		});
	}

	private tryLoadRefund(): void {
		const uuid = this._uuid();
		const accountId = this.accountStore?.accountId() ?? null;
		if (!uuid) {
			return;
		}
		if (this.mode() === 'client' && accountId == null) {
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

		this.actionError.set(null);
		this.actionLoading.set(true);
		this.apollo
			.mutate<{ cancelRefundRequest: RefundRequestOutput }>({
				mutation: CANCEL_REFUND_REQUEST,
				variables: { refundRequestId: r.id },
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

	private mapRefund(item: RefundRequestOutput): RefundRequestDetail {
		return {
			id: item.id,
			uuid: item.uuid ?? null,
			dateCreate: item.dateCreate ?? null,
			documentNumber: item.documentNumber,
			documentDate: item.documentDate ?? null,
			contactFullName: item.contactFullName,
			statusId: item.status?.id ?? item.statusId ?? null,
			statusName: item.status?.name ?? null,
			deliverToWarehouse: item.deliverToWarehouse ?? null,
			reasonName: item.reason?.name ?? null,
			qualitySubtypeLabel: this.refundQualitySubtypeDetailLabel(item.qualitySubtype),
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
