import { Component, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Apollo } from 'apollo-angular';
import { filter, switchMap } from 'rxjs';
import {
	GET_REFUND_REQUEST_BY_KEY,
	GET_REFUND_REQUEST_PRODUCTS,
	GENERATE_REFUND_DOCUMENTS_BY_REQUEST_ID,
} from '../../graphql';
import { environment } from '@environments/environment';
import { AuthenticationService } from '../../../../core/services/authentication.service';
import { RefundChatComponent } from './refund-chat/refund-chat.component';

export interface RefundRequestDetail {
	id: number;
	key: string;
	dateCreate?: string | null;
	documentNumber: string;
	documentDate?: string | null;
	statusId: number;
	statusName: string;
	reasonName: string;
	contractorTitle?: string | null;
}

export interface RefundRequestProductLine {
	article?: string | null;
	name: string;
	qty: number;
	price: number;
	gtd?: string | null;
}

@Component({
	selector: 'ets-refund-detail-page',
	standalone: true,
	imports: [CommonModule, RouterLink, RefundChatComponent],
	template: `
		<div class="max-w-2xl mx-auto">
			<div class="mb-4">
				<a
					routerLink="/layout/profile/refunds"
					class="text-sm text-blue-600 hover:underline"
				>
					← К списку возвратов
				</a>
			</div>
			@if (loading()) {
				<p class="text-gray-500 py-8">Загрузка заявки…</p>
			} @else if (error()) {
				<p class="text-red-600 py-8">{{ error() }}</p>
			} @else if (refund()) {
				<div class="rounded-xl border border-gray-200 bg-white p-6 shadow space-y-4">
					<h1 class="text-xl font-semibold">Заявка на возврат № {{ refund()!.id }}</h1>
					<dl class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
						<dt class="text-gray-500">Документ</dt>
						<dd>{{ refund()!.documentNumber }}</dd>
						<dt class="text-gray-500">Дата документа</dt>
						<dd>
							{{
								refund()!.documentDate
									? (refund()!.documentDate | date: 'dd.MM.yyyy')
									: '—'
							}}
						</dd>
						<dt class="text-gray-500">Дата создания заявки</dt>
						<dd>
							{{
								refund()!.dateCreate
									? (refund()!.dateCreate | date: 'dd.MM.yyyy HH:mm')
									: '—'
							}}
						</dd>
						<dt class="text-gray-500">Контрагент</dt>
						<dd>{{ refund()!.contractorTitle ?? '—' }}</dd>
						<dt class="text-gray-500">Причина</dt>
						<dd>{{ refund()!.reasonName }}</dd>
						<dt class="text-gray-500">Статус</dt>
						<dd>
							<span
								class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
								[class]="statusClass()"
							>
								{{ refund()!.statusName }}
							</span>
						</dd>
					</dl>
					@if (products().length > 0) {
						<div class="pt-4 border-t border-gray-100">
							<h2 class="text-sm font-medium text-gray-700 mb-2">
								Товары, заявленные к возврату
							</h2>
							<div class="overflow-x-auto rounded border border-gray-200">
								<table class="min-w-full text-sm">
									<thead
										class="bg-gray-100 text-left text-xs font-medium text-gray-600"
									>
										<tr>
											<th class="px-3 py-2">Артикул</th>
											<th class="px-3 py-2">Наименование</th>
											<th class="px-3 py-2">Кол-во</th>
											<th class="px-3 py-2">Цена</th>
											<th class="px-3 py-2">ГТД</th>
										</tr>
									</thead>
									<tbody class="divide-y divide-gray-100">
										@for (p of products(); track $index) {
											<tr>
												<td class="px-3 py-2">{{ p.article ?? '—' }}</td>
												<td class="px-3 py-2">{{ p.name }}</td>
												<td class="px-3 py-2">{{ p.qty }}</td>
												<td class="px-3 py-2">{{ p.price }}</td>
												<td class="px-3 py-2">{{ p.gtd ?? '—' }}</td>
											</tr>
										}
									</tbody>
								</table>
							</div>
						</div>
					}
					<div class="pt-4 border-t border-gray-100">
						<button
							type="button"
							class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
							[disabled]="downloadLoading()"
							(click)="downloadDocuments()"
						>
							@if (downloadLoading()) {
								Загрузка…
							} @else {
								Скачать документы
							}
						</button>
						@if (downloadError()) {
							<p class="mt-2 text-red-600 text-sm">{{ downloadError() }}</p>
						}
					</div>

					<!-- Чат по заявке -->
					<div class="pt-4 border-t border-gray-100">
						<ets-refund-chat [refundRequestId]="refund()!.id" />
					</div>
				</div>
			} @else {
				<p class="text-gray-500 py-8">Заявка не найдена.</p>
			}
		</div>
	`,
})
export class RefundDetailPageComponent implements OnInit {
	private readonly route = inject(ActivatedRoute);
	private readonly apollo = inject(Apollo);
	private readonly authService = inject(AuthenticationService);
	private readonly destroyRef = inject(DestroyRef);

	readonly refund = signal<RefundRequestDetail | null>(null);
	readonly products = signal<RefundRequestProductLine[]>([]);
	readonly loading = signal(true);
	readonly error = signal<string | null>(null);
	readonly downloadLoading = signal(false);
	readonly downloadError = signal<string | null>(null);

	readonly statusClass = computed(() => {
		const r = this.refund();
		if (!r) return 'bg-gray-100 text-gray-800';
		const id = r.statusId;
		if (id === 1) return 'bg-blue-100 text-blue-800';
		if (id === 3 || id === 5 || id === 6 || id === 7) return 'bg-green-100 text-green-800';
		return 'bg-gray-100 text-gray-800';
	});

	ngOnInit(): void {
		this.route.paramMap
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				filter(params => {
					const key = params.get('key')?.trim();
					if (!key) {
						this.loading.set(false);
						this.error.set('Некорректная ссылка на заявку');
						return false;
					}
					return true;
				}),
				switchMap(params => {
					const key = params.get('key')!.trim();
					this.loading.set(true);
					this.error.set(null);
					this.refund.set(null);
					this.products.set([]);
					return this.apollo.watchQuery<{ refundRequestByKey: RefundRequestDetail | null }>({
						query: GET_REFUND_REQUEST_BY_KEY,
						variables: { key },
						fetchPolicy: 'network-only',
					}).valueChanges;
				}),
			)
			.subscribe({
				next: res => {
					this.loading.set(false);
					const data = res.data?.refundRequestByKey;
					this.refund.set(data ?? null);
					if (data?.id != null) {
						this.loadProducts(data.id);
					}
				},
				error: err => {
					this.loading.set(false);
					this.error.set(err?.message ?? 'Ошибка загрузки заявки');
				},
			});
	}

	private loadProducts(refundRequestId: number): void {
		this.apollo
			.query<{ refundRequestProducts: RefundRequestProductLine[] }>({
				query: GET_REFUND_REQUEST_PRODUCTS,
				variables: { refundRequestId },
			})
			.subscribe({
				next: res => {
					this.products.set(res.data?.refundRequestProducts ?? []);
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
			.subscribe({
				next: res => {
					this.downloadLoading.set(false);
					const url = res.data?.generateRefundDocumentsByRequestId?.downloadUrl;
					if (url) {
						const base = (environment.apiUrl ?? '').replace(/\/$/, '');
						const fullUrl = base + (url.startsWith('/') ? url : `/${url}`);
						const token = this.authService.getAccessToken();
						fetch(fullUrl, {
							headers: token ? { Authorization: `Bearer ${token}` } : {},
							credentials: 'include',
						})
							.then(resp =>
								resp.ok
									? resp.blob()
									: Promise.reject(new Error('Download failed')),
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
					}
				},
				error: err => {
					this.downloadLoading.set(false);
					this.downloadError.set(err?.message ?? 'Ошибка генерации документов');
				},
			});
	}
}
