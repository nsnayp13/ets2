import { Component, effect, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import type { RefundRequestOutput, Scalars } from '@common/back-gql/graphql';
import { GET_REFUND_REQUESTS } from '../../graphql';
import { AccountStore } from '../../stores';

type RefundRequestId = Scalars['RefundRequestId']['output'];

export interface RefundRequestSummary {
	id: RefundRequestId;
	uuid?: string | null;
	isDraft?: boolean | null;
	dateCreate?: string | null;
	documentNumber: string;
	documentDate?: string | null;
	statusId?: number | null;
	statusName?: string | null;
	reasonName?: string | null;
	contractorTitle?: string | null;
}

@Component({
	selector: 'ets-refunds-page',
	standalone: true,
	imports: [CommonModule, RouterLink],
	template: `
		<div class="max-w-7xl mx-auto py-4">
			<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
				@if (!isPlainListMode()) {
					<div>
						<h1 class="text-2xl font-semibold">Мои возвраты</h1>
						<p class="text-sm text-gray-500 mt-1">
							Аккаунт:
							<strong class="text-gray-800">{{ accountName() }}</strong>
						</p>
					</div>
				}
				<a
					routerLink="/layout/profile/refunds/new"
					queryParamsHandling="merge"
					class="inline-flex items-center px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors"
				>
					Подать заявку на возврат
				</a>
			</div>

			@if (loading()) {
				<p class="text-gray-500 py-8">Загрузка возвратов...</p>
			} @else if (error()) {
				<p class="text-red-600 py-8">{{ error() }}</p>
			} @else if (refunds().length === 0) {
				<p class="text-gray-500 py-8">Нет возвратов для текущего аккаунта.</p>
			} @else {
				<div class="rounded-xl border border-gray-200 bg-white shadow overflow-hidden">
					<div class="overflow-x-auto">
						<table class="min-w-full text-sm">
							<thead
								class="bg-gray-100/80 text-left text-xs font-medium text-gray-600 uppercase tracking-wide"
							>
								<tr>
									<th class="px-4 py-2">№</th>
									<th class="px-4 py-2">Дата создания</th>
									<th class="px-4 py-2">Номер документа</th>
									<th class="px-4 py-2">Дата документа</th>
									<th class="px-4 py-2">Контрагент</th>
									<th class="px-4 py-2">Причина</th>
									<th class="px-4 py-2">Статус</th>
									<th class="px-4 py-2"></th>
								</tr>
							</thead>
							<tbody class="divide-y divide-gray-100">
								@for (row of refunds(); track row.id) {
									<tr class="hover:bg-gray-50/50">
										<td class="px-4 py-2.5 font-medium text-gray-800">
											{{ row.id }}
										</td>
										<td class="px-4 py-2.5 text-gray-700">
											{{
												row.dateCreate
													? (row.dateCreate | date: 'dd.MM.yyyy HH:mm')
													: '—'
											}}
										</td>
										<td class="px-4 py-2.5 text-gray-700">
											{{ row.documentNumber }}
										</td>
										<td class="px-4 py-2.5 text-gray-700">
											{{
												row.documentDate
													? (row.documentDate | date: 'dd.MM.yyyy')
													: '—'
											}}
										</td>
										<td class="px-4 py-2.5 text-gray-700">
											{{ row.contractorTitle ?? '—' }}
										</td>
										<td class="px-4 py-2.5 text-gray-700">
											{{ row.reasonName }}
										</td>
										<td class="px-4 py-2.5">
											<span
												class="inline-flex px-2 py-0.5 rounded text-xs font-medium"
												[class.bg-blue-100]="row.isDraft || row.statusId === 1"
												[class.text-blue-800]="row.isDraft || row.statusId === 1"
												[class.bg-gray-100]="!row.isDraft && row.statusId !== 1"
												[class.text-gray-800]="!row.isDraft && row.statusId !== 1"
											>
												{{ row.statusName }}
											</span>
										</td>
										<td class="px-4 py-2.5">
											<a
												[routerLink]="['/layout/profile/refunds', row.uuid ?? row.id]"
												queryParamsHandling="merge"
												class="text-blue-600 hover:underline font-medium"
											>
												{{ row.isDraft ? 'Продолжить' : 'Открыть' }}
											</a>
										</td>
									</tr>
								}
							</tbody>
						</table>
					</div>
				</div>
			}
		</div>
	`,
})
export class RefundsPageComponent {
	private readonly apollo = inject(Apollo);
	private readonly accountStore = inject(AccountStore);
	private readonly route = inject(ActivatedRoute);

	private readonly _loading = signal(true);
	private readonly _error = signal<string | null>(null);
	private readonly _refunds = signal<RefundRequestSummary[]>([]);

	readonly loading = this._loading.asReadonly();
	readonly error = this._error.asReadonly();
	readonly refunds = this._refunds.asReadonly();
	readonly accountName = computed(() => this.accountStore.clientName() ?? '—');
	readonly isPlainListMode = computed(
		() => this.route.snapshot.queryParamMap.get('headless') === 'true',
	);

	constructor() {
		effect(() => {
			if (this.accountStore.accountId() != null) {
				this.load();
			}
		});
	}

	private load(): void {
		this._loading.set(true);
		this._error.set(null);
		this.apollo
			.watchQuery<{ refundRequests: RefundRequestOutput[] }>({
				query: GET_REFUND_REQUESTS,
				variables: {
					filter: {
						isMy: true,
					},
				},
				fetchPolicy: 'network-only',
			})
			.valueChanges.subscribe({
				next: res => {
					this._loading.set(false);
					const list = (res.data?.refundRequests ?? []).map(
						(item): RefundRequestSummary => ({
							id: item.id,
							uuid: item.uuid ?? null,
							isDraft: item.isDraft ?? null,
							dateCreate: item.dateCreate ?? null,
							documentNumber: item.documentNumber,
							documentDate: item.documentDate ?? null,
							statusId: item.status?.id ?? item.statusId ?? null,
							statusName: item.status?.name ?? null,
							reasonName: item.reason?.name ?? null,
							contractorTitle: item.contractor?.title ?? null,
						}),
					);
					this._refunds.set(list);
				},
				error: err => {
					this._loading.set(false);
					this._error.set(err?.message ?? 'Ошибка загрузки возвратов');
					this._refunds.set([]);
				},
			});
	}
}
