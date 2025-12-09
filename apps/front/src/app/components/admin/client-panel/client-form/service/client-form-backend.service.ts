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
	 * Получение одного пользователя по ID
	 */
	// getUser(id: number): Observable<UserFormData> {
	// 	return this.apollo
	// 		.query<GetUserResponse>({
	// 			query: GET_USER,
	// 			variables: { id },
	// 			fetchPolicy: 'network-only',
	// 		})
	// 		.pipe(map(result => this.transformBackendToForm(result.data.user)));
	// }

	/**
	 * Получение всех пользователей
	 */
	// getUsers(active?: boolean, isFake?: boolean, ids?: number[]): Observable<UserFormData[]> {
	// 	return this.apollo
	// 		.query<GetUsersResponse>({
	// 			query: GET_USERS,
	// 			variables: { active, isFake, ids },
	// 			fetchPolicy: 'cache-first',
	// 		})
	// 		.pipe(map(result => result.data.users.map(user => this.transformBackendToForm(user))));
	// }

	/**
	 * Создание нового пользователя
	 */
	// createUser(data: UserFormData): Observable<UserFormData> {
	// 	const input = this.transformFormToInput(data);

	// 	return this.apollo
	// 		.mutate<CreateUserResponse>({
	// 			mutation: CREATE_USER,
	// 			variables: { input },
	// 		})
	// 		.pipe(
	// 			map(result => {
	// 				if (!result.data?.createUser) {
	// 					throw new Error('Ошибка создания пользователя');
	// 				}
	// 				return this.transformBackendToForm(result.data.createUser);
	// 			}),
	// 		);
	// }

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
	// updateUser(data: UserFormData): Observable<UserFormData> {
	// 	const input = {
	// 		id: data.id,
	// 		name: data.name,
	// 		name1c: data.name1c,
	// 		secondName: data.secondName,
	// 		lastName: data.lastName,
	// 		active: data.active,
	// 		departmentId: data.departmentId,
	// 		sectionId: data.sectionId,
	// 		accountId: data.accountId,
	// 		email: data.email,
	// 		phoneWork: data.phoneWork,
	// 		position: data.position,
	// 		showInListManager: data.showInListManager,
	// 		showInMonitor: data.showInMonitor,
	// 		showInContacts: data.showInContacts,
	// 		isFake: data.isFake,
	// 		// Фильтруем userExts: передаем только заполненные элементы (с providerId)
	// 		userExts: data.userExts
	// 			?.filter(ext => ext.providerId !== null && ext.providerId !== undefined)
	// 			.map(ext => ({
	// 				id: ext.id || undefined, // Передаем id только если он есть
	// 				ext: ext.ext || '',
	// 				providerId: ext.providerId,
	// 			})),
	// 		// Передаем массив ID ролей
	// 		roles: data.roles,
	// 	};

	// 	return this.apollo
	// 		.mutate<UpdateAccountResponse>({
	// 			mutation: UPDATE_USER,
	// 			variables: { input },
	// 			// Не кешируем результат мутации, всегда получаем свежие данные с сервера
	// 			fetchPolicy: 'no-cache',
	// 			// Перезапрашиваем данные пользователя после мутации для обновления кеша
	// 			refetchQueries: [
	// 				{
	// 					query: GET_USER,
	// 					variables: { id: data.id },
	// 					// Принудительно получаем данные с сервера, игнорируя кеш
	// 					fetchPolicy: 'network-only',
	// 				},
	// 			],
	// 			// Ждем завершения перезапроса перед возвратом результата
	// 			awaitRefetchQueries: true,
	// 		})
	// 		.pipe(
	// 			map(result => {
	// 				if (!result.data?.updateUser) {
	// 					throw new Error('Ошибка обновления пользователя');
	// 				}
	// 				return this.transformBackendToForm(result.data.updateUser);
	// 			}),
	// 		);
	// }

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
			active: data.active,
			apiEnabled: data.apiEnabled,
			complexEnabled: data.complexEnabled,
			minOrderSum: data.minOrderSum,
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
	 * Удаление пользователя
	 */
	// deleteUser(id: number): Observable<boolean> {
	// 	return this.apollo
	// 		.mutate<DeleteUserResponse>({
	// 			mutation: DELETE_USER,
	// 			variables: { id },
	// 		})
	// 		.pipe(
	// 			map(result => {
	// 				if (result.data?.deleteUser === undefined) {
	// 					throw new Error('Ошибка удаления пользователя');
	// 				}
	// 				return result.data.deleteUser;
	// 			}),
	// 		);
	// }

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
			active: backend.active,
			apiEnabled: backend.apiEnabled,
			complexEnabled: backend.complexEnabled,
			minOrderSum: backend.minOrderSum,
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
