import { inject, Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map, Observable } from 'rxjs';
import {
	AccountResponse,
	GET_ACCOUNT,
	GetAccountResponse,
	UPDATE_ACCOUNT,
	UpdateAccountResponse,
} from '../account-form.graphql';
import { AccountFormData } from '../account-form.interface';

@Injectable({
	providedIn: 'root',
})
export class AccountFormBackendService {
	private apollo = inject(Apollo);

	/**
	 * Получение одного аккаунта по ID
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
	 * Примечание: Мутация createAccount отсутствует в GraphQL схеме
	 * Создание аккаунтов происходит через другой механизм (например, signup)
	 */
	createAccount(_data: AccountFormData): Observable<AccountFormData> {
		throw new Error(
			'Создание аккаунта через форму не поддерживается. Используйте механизм регистрации.',
		);
	}

	/**
	 * Обновление существующего аккаунта
	 */
	updateAccount(data: AccountFormData): Observable<AccountFormData> {
		if (!data.id) {
			throw new Error('ID аккаунта обязателен для обновления');
		}

		const input = {
			id: data.id,
			email: data.email,
			phone: data.phone,
			name: data.name,
			secondName: data.secondName,
			lastName: data.lastName,
			apiEnabled: data.apiEnabled,
		};

		return this.apollo
			.mutate<UpdateAccountResponse>({
				mutation: UPDATE_ACCOUNT,
				variables: { input },
				// Не кешируем результат мутации, всегда получаем свежие данные с сервера
				fetchPolicy: 'no-cache',
				// Перезапрашиваем данные аккаунта после мутации для обновления кеша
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
						throw new Error('Ошибка обновления аккаунта');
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
			email: backend.email,
			phone: backend.phone,
			name: backend.name,
			secondName: backend.secondName,
			lastName: backend.lastName,
			active: backend.active,
			apiEnabled: backend.apiEnabled,
			complexEnabled: backend.complexEnabled,
			hideCheap: backend.hideCheap,
			hideCheapValue: backend.hideCheapValue,
			maxHitCount: backend.maxHitCount,
			minOrderSum: backend.minOrderSum,
			branchId: backend.branchId,
			contractorDefaultId: backend.contractorDefaultId,
			dateCreate: backend.dateCreate,
		};
	}

	/**
	 * Преобразование данных формы в Input для создания/обновления
	 */
	private transformFormToInput(form: AccountFormData): Omit<AccountFormData, 'id'> {
		return {
			email: form.email,
			phone: form.phone,
			name: form.name,
			secondName: form.secondName,
			lastName: form.lastName,
			active: form.active,
			apiEnabled: form.apiEnabled,
			complexEnabled: form.complexEnabled,
			hideCheap: form.hideCheap,
			hideCheapValue: form.hideCheapValue,
			maxHitCount: form.maxHitCount,
			minOrderSum: form.minOrderSum,
			branchId: form.branchId,
			contractorDefaultId: form.contractorDefaultId,
		};
	}
}
