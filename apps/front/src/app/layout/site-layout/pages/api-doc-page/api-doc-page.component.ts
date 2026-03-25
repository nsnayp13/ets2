import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ApiDocExampleComponent, ApiDocExampleVar } from './api-doc-example.component';
import { GET_EXT_API_TOKEN, REGENERATE_EXT_API_TOKEN } from '../../graphql';

/** Страница документации внешнего API v1.3: ключи, подпись, примеры запросов. */
@Component({
	selector: 'ets-api-doc-page',
	standalone: true,
	imports: [CommonModule, FormsModule, ApiDocExampleComponent],
	templateUrl: './api-doc-page.component.html',
	styleUrl: './api-doc-page.component.css',
})
export class ApiDocPageComponent implements OnInit {
	private readonly apollo = inject(Apollo);

	accessToken = '';
	secretKey = '';
	readonly tokenLoadStatus = signal<'idle' | 'loading' | 'ok' | 'empty' | 'error'>('idle');
	readonly tokenLoadMessage = signal('');
	readonly tokenRegenerateLoading = signal(false);

	ngOnInit(): void {
		void this.loadExtApiToken();
	}

	/** Подстановка текущих ключей при открытии страницы (без отдельной кнопки). */
	private async loadExtApiToken(): Promise<void> {
		this.tokenLoadStatus.set('loading');
		this.tokenLoadMessage.set('');
		try {
			const res = await firstValueFrom(
				this.apollo.query<{ extApiToken: { access: string; secret: string } | null }>({
					query: GET_EXT_API_TOKEN,
					fetchPolicy: 'network-only',
				}),
			);
			const row = res.data?.extApiToken;
			if (row) {
				this.accessToken = row.access;
				this.secretKey = row.secret;
				this.tokenLoadStatus.set('ok');
				this.tokenLoadMessage.set('Ключи загружены с сервера.');
			} else {
				this.tokenLoadStatus.set('empty');
				this.tokenLoadMessage.set(
					'Нет доступного API-ключа: проверьте, что для аккаунта включён API и выдан токен (isApi).',
				);
			}
		} catch {
			this.tokenLoadStatus.set('error');
			this.tokenLoadMessage.set('Не удалось загрузить ключи. Введите access token и secret вручную.');
		}
	}

	async regenerateExtApiToken(): Promise<void> {
		this.tokenRegenerateLoading.set(true);
		this.tokenLoadMessage.set('');
		try {
			const res = await firstValueFrom(
				this.apollo.mutate<{ regenerateExtApiToken: { access: string; secret: string } }>({
					mutation: REGENERATE_EXT_API_TOKEN,
					errorPolicy: 'all',
				}),
			);
			const err = res.errors?.[0]?.message;
			if (err) {
				this.tokenLoadStatus.set('error');
				this.tokenLoadMessage.set(err);
				return;
			}
			const row = res.data?.regenerateExtApiToken;
			if (row) {
				this.accessToken = row.access;
				this.secretKey = row.secret;
				this.tokenLoadStatus.set('ok');
				this.tokenLoadMessage.set('Новые ключи созданы. Прежние ключи удалены и больше не действуют.');
			} else {
				this.tokenLoadStatus.set('error');
				this.tokenLoadMessage.set('Не удалось создать ключи.');
			}
		} catch {
			this.tokenLoadStatus.set('error');
			this.tokenLoadMessage.set('Не удалось создать ключи. Проверьте авторизацию и что API включён для аккаунта.');
		} finally {
			this.tokenRegenerateLoading.set(false);
		}
	}

	/** Стабильные ссылки для [vars], чтобы не дергать дочерние формы на каждом CD. */
	readonly varsExtFindByNumber: ApiDocExampleVar[] = [{ key: 'query', value: '1315202037' }];
	readonly varsExtGetOffers: ApiDocExampleVar[] = [{ key: 'key', value: '' }];
	readonly varsExtAddToBasket: ApiDocExampleVar[] = [
		{ key: 'offerKey', value: '' },
		{ key: 'qty', value: '1' },
	];
	readonly varsExtGetBasket: ApiDocExampleVar[] = [];
	readonly varsExtRemoveBasketItem: ApiDocExampleVar[] = [{ key: 'basketItemKey', value: '' }];
	readonly varsExtChangeQty: ApiDocExampleVar[] = [
		{ key: 'basketItemKey', value: '' },
		{ key: 'qty', value: '2' },
	];
	readonly varsExtBasketClear: ApiDocExampleVar[] = [];
	readonly varsExtCreateOrder: ApiDocExampleVar[] = [{ key: 'comment', value: '' }];
}
