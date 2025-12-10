import { inject, Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map, Observable } from 'rxjs';
import {
	AccountResponse,
	CREATE_ACCOUNT,
	CreateAccountResponse,
	GET_ACCOUNT,
	GetAccountResponse,
	UPDATE_ACCOUNT,
	UpdateAccountResponse,
} from '../client-form.graphql';
import { AccountFormData } from '../user-form.interface';

@Injectable({
	providedIn: 'root',
})
export class ClientFormBackendService {
	private apollo = inject(Apollo);

	/**
	 * Получение одного пользователя по ID
	 */
	getAccount(id: number): Observable<AccountFormData> {
		return this.apollo
			.query<GetAccountResponse>({
				query: GET_ACCOUNT,
				variables: { id },
				errorPolicy: 'all',
			})
			.pipe(map(result => this.transformBackendToForm(result.data.account)));
	}

	/**
	 * Создание нового аккаунта
	 */
	createAccount(data: AccountFormData): Observable<AccountFormData> {
		const input = this.transformFormToInput(data);

		return this.apollo
			.mutate<CreateAccountResponse>({
				mutation: CREATE_ACCOUNT,
				variables: { input },
			})
			.pipe(
				map(result => {
					if (!result.data?.createAccount) {
						throw new Error('Ошибка создания пользователя');
					}
					return this.transformBackendToForm(result.data.createAccount);
				}),
			);
	}

	/**
	 * Обновление существующего пользователя
	 */
	updateAccount(data: AccountFormData): Observable<AccountFormData> {
		const input = {
			id: data.id,
			email: data.email,
			phone: data.phone,
			name: data.name,
			lastName: data.lastName,
		};

		return this.apollo
			.mutate<UpdateAccountResponse>({
				mutation: UPDATE_ACCOUNT,
				variables: { input },
				// Не кешируем результат мутации, всегда получаем свежие данные с сервера
				fetchPolicy: 'no-cache',
				// Перезапрашиваем данные пользователя после мутации для обновления кеша
				refetchQueries: [
					{
						query: GET_ACCOUNT,
						variables: { id: data.id },
						// Принудительно получаем данные с сервера, игнорируя кеш
						fetchPolicy: 'network-only',
					},
				],
				// Ждем завершения перезапроса перед возвратом результата
				awaitRefetchQueries: true,
			})
			.pipe(
				map(result => {
					if (!result.data?.updateAccount) {
						throw new Error('Ошибка обновления пользователя');
					}
					return this.transformBackendToForm(result.data.updateAccount);
				}),
			);
	}

	/**
	 * Преобразование данных из Backend в формат формы
	 */
	private transformBackendToForm(backend: AccountResponse): AccountFormData {
		return {
			id: backend.id,
			name: backend.name || '',
			email: backend.email,
			phone: backend.phone,
			lastName: backend.lastName,
		};
	}

	/**
	 * Преобразование данных формы в Input для создания/обновления
	 */
	private transformFormToInput(form: AccountFormData): Omit<AccountFormData, 'id'> {
		return {
			name: form.name,
		};
	}
}
