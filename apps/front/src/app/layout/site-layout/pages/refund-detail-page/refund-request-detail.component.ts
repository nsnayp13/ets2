import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Input, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import type { RefundRequestOutput, Scalars } from '@common/back-gql/graphql';
import {
	CANCEL_REFUND_REQUEST,
	CHANGE_REFUND_REQUEST_STATUS,
	GENERATE_REFUND_DOCUMENTS_BY_REQUEST_ID,
	GET_REFUND_REQUEST,
	GET_REFUND_REQUEST_STATUSES,
} from '../../graphql';
import { AccountStore } from '../../stores';
import { environment } from '@environments/environment';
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
	reasonName?: string | null;
	contractorTitle?: string | null;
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
		<div class="max-w-7xl mx-auto">
			@if (mode() === 'client') {
				<div class="mb-4">
					<a routerLink="/layout/profile/refunds" class="text-sm text-blue-600 hover:underline">
						← К списку возвратов
					</a>
				</div>
			}

			@if (loading()) {
				<p class="text-gray-500 py-8">Загрузка заявки…</p>
			} @else if (error()) {
				<p class="text-red-600 py-8">{{ error() }}</p>
			} @else if (refund()) {
				<div class="grid gap-6 items-stretch xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.9fr)] xl:h-[700px]">
					<div class="rounded-xl border border-gray-200 bg-white p-6 shadow h-full min-h-0 flex flex-col overflow-hidden">
						<div class="space-y-4">
							<h1 class="text-xl font-semibold">Заявка на возврат № {{ refund()!.id }}</h1>
							<dl class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
								<dt class="text-gray-500">Документ</dt>
								<dd>{{ refund()!.documentNumber }}</dd>
								<dt class="text-gray-500">Дата документа</dt>
								<dd>{{ refund()!.documentDate ? (refund()!.documentDate | date: 'dd.MM.yyyy') : '—' }}</dd>
								<dt class="text-gray-500">Дата создания заявки</dt>
								<dd>{{ refund()!.dateCreate ? (refund()!.dateCreate | date: 'dd.MM.yyyy HH:mm') : '—' }}</dd>
								<dt class="text-gray-500">Контрагент</dt>
								<dd>{{ refund()!.contractorTitle ?? '—' }}</dd>
								<dt class="text-gray-500">Контакт</dt>
								<dd>{{ refund()!.contactFullName }}</dd>
								<dt class="text-gray-500">Причина</dt>
								<dd>{{ refund()!.reasonName ?? '—' }}</dd>
								<dt class="text-gray-500">Статус</dt>
								<dd>
									<span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium" [class]="statusClass()">
										{{ refund()!.statusName ?? '—' }}
									</span>
								</dd>
							</dl>

							<div class="pt-4 border-t border-gray-100">
								<div class="flex flex-wrap gap-2">
									<button
										type="button"
										class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
										[disabled]="downloadLoading()"
										(click)="downloadDocuments()"
									>
										@if (downloadLoading()) { Загрузка… } @else { Скачать документы }
									</button>
									@if (mode() === 'client' && canClientCancel()) {
										<button
											type="button"
											class="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
											[disabled]="actionLoading()"
											(click)="cancelRefund()"
										>
											@if (actionLoading()) { Отмена… } @else { Отменить заявку }
										</button>
									}
								</div>
								@if (mode() === 'manager') {
									<div class="mt-3 flex flex-wrap items-center gap-2">
										<select
											class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 disabled:opacity-50"
											[disabled]="statusesLoading() || actionLoading()"
											[ngModel]="selectedManagerStatusId()"
											(ngModelChange)="selectedManagerStatusId.set($event)"
										>
											<option [ngValue]="null">Выберите статус</option>
											@for (status of statusOptions(); track status.id) {
												<option [ngValue]="status.id">{{ status.name }}</option>
											}
										</select>
										<button
											type="button"
											class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
											[disabled]="!canManagerChangeStatus()"
											(click)="changeStatus()"
										>
											@if (actionLoading()) { Сохранение… } @else { Сменить статус }
										</button>
									</div>
								}
								@if (downloadError()) {
									<p class="mt-2 text-red-600 text-sm">{{ downloadError() }}</p>
								}
								@if (actionError()) {
									<p class="mt-2 text-red-600 text-sm">{{ actionError() }}</p>
								}
							</div>
						</div>

						<div class="mt-6 pt-5 border-t border-gray-100 flex-1 min-h-0 flex flex-col">
							<h2 class="text-sm font-medium text-gray-700 mb-3">Товары, заявленные к возврату</h2>
							@if (refund()!.products.length > 0) {
								<div class="flex-1 min-h-0 overflow-auto rounded border border-gray-200">
									<table class="min-w-full text-sm">
										<thead class="bg-gray-100 text-left text-xs font-medium text-gray-600 sticky top-0">
											<tr>
												<th class="px-3 py-2">Артикул</th>
												<th class="px-3 py-2">Наименование</th>
												<th class="px-3 py-2">Кол-во</th>
												<th class="px-3 py-2">Цена</th>
												<th class="px-3 py-2">ГТД</th>
											</tr>
										</thead>
										<tbody class="divide-y divide-gray-100 bg-white">
											@for (p of refund()!.products; track p.id) {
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
								<div class="flex-1 rounded border border-dashed border-gray-200 bg-gray-50 flex items-center justify-center text-sm text-gray-500">
									Нет товаров в заявке
								</div>
							}
						</div>
					</div>

					<div class="h-full min-h-0">
						<ets-refund-chat [refundRequestId]="refund()!.id" [mode]="mode()" />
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

	readonly canManagerChangeStatus = computed(() => {
		if (this.mode() !== 'manager' || this.actionLoading()) return false;
		const currentStatusId = this.refund()?.statusId ?? null;
		const selected = this.selectedManagerStatusId();
		return selected != null && selected !== currentStatusId;
	});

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
				query: GET_REFUND_REQUEST,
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
					if (updated && this.refund()) {
						this.refund.set({
							...this.refund()!,
							statusId: updated.status?.id ?? updated.statusId ?? this.refund()!.statusId,
							statusName: updated.status?.name ?? this.refund()!.statusName,
						});
						this.selectedManagerStatusId.set(
							updated.status?.id ?? updated.statusId ?? this.refund()!.statusId ?? null,
						);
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

		this.actionError.set(null);
		this.actionLoading.set(true);
		this.apollo
			.mutate<{ changeRefundRequestStatus: RefundRequestOutput }>({
				mutation: CHANGE_REFUND_REQUEST_STATUS,
				variables: { refundRequestId: r.id, statusId },
			})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					const updated = res.data?.changeRefundRequestStatus;
					this.actionLoading.set(false);
					if (updated && this.refund()) {
						this.refund.set({
							...this.refund()!,
							statusId: updated.status?.id ?? updated.statusId ?? this.refund()!.statusId,
							statusName: updated.status?.name ?? this.refund()!.statusName,
						});
						this.selectedManagerStatusId.set(
							updated.status?.id ?? updated.statusId ?? this.refund()!.statusId ?? null,
						);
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
			reasonName: item.reason?.name ?? null,
			contractorTitle: item.contractor?.title ?? null,
			products: (item.products ?? []).map(product => ({
				id: product.id,
				name: product.nameFromDocument,
				qty: product.qty,
				price: product.priceFromDocument,
				gtd: product.gtd ?? null,
			})),
		};
	}
}

