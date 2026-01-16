import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Apollo, gql } from 'apollo-angular';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const GET_OFFER_REQUESTS = gql`
	query GetOfferRequests {
		offerRequests {
			id
			title
			dateCreate
			dateModified
			status
			accountId
			userId
			basketId
			orderId
		}
	}
`;

const CREATE_OFFER_REQUEST = gql`
	mutation CreateOfferRequest($input: CreateOfferRequestInput!) {
		createOfferRequest(input: $input) {
			id
			title
			dateCreate
			status
			accountId
			userId
			basketId
		}
	}
`;

const SEARCH_ACCOUNTS = gql`
	query SearchAccounts($query: String!) {
		accountSearch(query: $query) {
			id
			email
			clientName
		}
	}
`;

interface OfferRequest {
	id: number;
	title?: string;
	dateCreate: Date;
	dateModified: Date;
	status: string;
	accountId: number;
	userId: number;
	basketId: number;
	orderId?: number | null;
}

interface AccountSearchResult {
	id: number;
	email: string;
	clientName: string;
}

@Component({
	selector: 'ets-procenki-list',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		ButtonModule,
		TableModule,
		TagModule,
		DialogModule,
		InputTextModule,
		SelectModule,
	],
	providers: [MessageService],
	templateUrl: './procenki-list.component.html',
	styleUrls: ['./procenki-list.component.scss'],
})
export class ProcenkiListComponent implements OnInit {
	private apollo = inject(Apollo);
	private router = inject(Router);
	private messageService = inject(MessageService);

	offerRequests = signal<OfferRequest[]>([]);
	loading = signal(false);
	showCreateDialog = signal(false);

	// Форма создания
	formData = signal({
		accountId: null as number | null,
		title: '',
	});

	// Опции для dropdown с поиском
	accounts = signal<AccountSearchResult[]>([]);
	filteredAccounts = signal<AccountSearchResult[]>([]);
	selectedAccount = signal<AccountSearchResult | null>(null);

	ngOnInit() {
		this.loadOfferRequests();
	}

	loadOfferRequests() {
		this.loading.set(true);
		this.apollo
			.query<{ offerRequests: OfferRequest[] }>({
				query: GET_OFFER_REQUESTS,
			})
			.subscribe({
				next: ({ data }) => {
					this.offerRequests.set(data.offerRequests);
					this.loading.set(false);
				},
				error: _error => {
					this.messageService.add({
						severity: 'error',
						summary: 'Ошибка',
						detail: 'Не удалось загрузить список проценок',
					});
					this.loading.set(false);
				},
			});
	}

	/**
	 * Поиск аккаунтов по введенному запросу (фильтрация в p-select)
	 * @param event - событие с filter от p-select
	 */
	onAccountFilter(event: Any) {
		const query = event.filter?.trim() || '';

		// Если запрос пустой или слишком короткий
		if (!query || query.length < 2) {
			this.filteredAccounts.set([]);
			return;
		}

		this.apollo
			.query<{ accountSearch: AccountSearchResult[] }>({
				query: SEARCH_ACCOUNTS,
				variables: { query },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: ({ data }) => {
					this.filteredAccounts.set(data.accountSearch);
				},
				error: _error => {
					this.filteredAccounts.set([]);
				},
			});
	}

	/**
	 * Получить label для отображения аккаунта
	 */
	getAccountLabel(account: AccountSearchResult): string {
		return account.clientName ? `${account.email} (${account.clientName})` : account.email;
	}

	openCreateDialog() {
		this.formData.set({
			accountId: null,
			title: '',
		});
		this.selectedAccount.set(null);
		this.filteredAccounts.set([]);
		this.showCreateDialog.set(true);
	}

	closeCreateDialog() {
		this.showCreateDialog.set(false);
	}

	createOfferRequest() {
		const account = this.selectedAccount();

		if (!account) {
			this.messageService.add({
				severity: 'warn',
				summary: 'Внимание',
				detail: 'Выберите клиента',
			});
			return;
		}

		this.loading.set(true);

		this.apollo
			.mutate({
				mutation: CREATE_OFFER_REQUEST,
				variables: {
					input: {
						accountId: account.id,
						title: this.formData().title || undefined,
					},
				},
			})
			.subscribe({
				next: (result: Any) => {
					this.messageService.add({
						severity: 'success',
						summary: 'Успешно',
						detail: 'Проценка создана',
					});
					this.closeCreateDialog();
					this.loading.set(false);

					// Переходим на страницу проценки
					const offerRequestId = result.data.createOfferRequest.id;
					this.router.navigate(['/admin/procenki', offerRequestId]);
				},
				error: _error => {
					this.messageService.add({
						severity: 'error',
						summary: 'Ошибка',
						detail: 'Не удалось создать проценку',
					});
					this.loading.set(false);
				},
			});
	}

	onRowClick(offerRequest: OfferRequest) {
		this.router.navigate(['/admin/procenki', offerRequest.id]);
	}

	getStatusLabel(status: string, orderId?: number | null): string {
		// Если есть заказ, показываем как завершенную
		if (orderId) {
			return 'Завершена';
		}
		const labels: Record<string, string> = {
			draft: 'Черновик',
			active: 'Активна',
			completed: 'Завершена',
			cancelled: 'Отменена',
		};
		return labels[status] || status;
	}

	getStatusSeverity(status: string, orderId?: number | null): string {
		// Если есть заказ, показываем как завершенную
		if (orderId) {
			return 'secondary';
		}
		const severity: Record<string, string> = {
			draft: 'info',
			active: 'success',
			completed: 'secondary',
			cancelled: 'danger',
		};
		return severity[status] || 'info';
	}
}
