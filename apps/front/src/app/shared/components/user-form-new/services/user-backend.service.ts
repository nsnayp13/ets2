import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import {
	GET_USER,
	GET_USERS,
	CREATE_USER,
	UPDATE_USER,
	DELETE_USER,
	UserResponse,
	GetUserResponse,
	GetUsersResponse,
	CreateUserResponse,
	UpdateUserResponse,
	DeleteUserResponse,
} from '../user.graphql';
import { UserFormData } from '../user-form.interface';

@Injectable({
	providedIn: 'root',
})
export class UserBackendService {
	private apollo = inject(Apollo);

	/**
	 * Получение одного пользователя по ID
	 */
	getUser(id: number): Observable<UserFormData> {
		return this.apollo
			.query<GetUserResponse>({
				query: GET_USER,
				variables: { id },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => this.transformBackendToForm(result.data.user)));
	}

	/**
	 * Получение всех пользователей
	 */
	getUsers(active?: boolean, isFake?: boolean, ids?: number[]): Observable<UserFormData[]> {
		return this.apollo
			.query<GetUsersResponse>({
				query: GET_USERS,
				variables: { active, isFake, ids },
				fetchPolicy: 'cache-first',
			})
			.pipe(map(result => result.data.users.map(user => this.transformBackendToForm(user))));
	}

	/**
	 * Создание нового пользователя
	 */
	createUser(data: UserFormData): Observable<UserFormData> {
		const input = this.transformFormToInput(data);

		return this.apollo
			.mutate<CreateUserResponse>({
				mutation: CREATE_USER,
				variables: { input },
			})
			.pipe(
				map(result => {
					if (!result.data?.createUser) {
						throw new Error('Ошибка создания пользователя');
					}
					return this.transformBackendToForm(result.data.createUser);
				}),
			);
	}

	/**
	 * Обновление существующего пользователя
	 */
	updateUser(data: UserFormData): Observable<UserFormData> {
		const input = {
			id: data.id,
			name: data.name,
			name1c: data.name1c,
			secondName: data.secondName,
			lastName: data.lastName,
			active: data.active,
			departmentId: data.departmentId,
			sectionId: data.sectionId,
			accountId: data.accountId,
			email: data.email,
			phoneWork: data.phoneWork,
			position: data.position,
			showInListManager: data.showInListManager,
			showInMonitor: data.showInMonitor,
			showInContacts: data.showInContacts,
			isFake: data.isFake,
			// Фильтруем userExts: передаем только заполненные элементы (с providerId)
			userExts: data.userExts
				?.filter(ext => ext.providerId !== null && ext.providerId !== undefined)
				.map(ext => ({
					id: ext.id || undefined, // Передаем id только если он есть
					ext: ext.ext || '',
					providerId: ext.providerId,
				})),
			// Передаем массив ID ролей
			roles: data.roles,
			// Передаем массив ID подразделений доступа
			accessDepartments: data.accessDepartments,
			// Передаем ID файла фото
			photoFileId: data.photoFileId || null,
		};

		return this.apollo
			.mutate<UpdateUserResponse>({
				mutation: UPDATE_USER,
				variables: { input },
				// Не кешируем результат мутации, всегда получаем свежие данные с сервера
				fetchPolicy: 'no-cache',
				// Перезапрашиваем данные пользователя после мутации для обновления кеша
				refetchQueries: [
					{
						query: GET_USER,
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
					if (!result.data?.updateUser) {
						throw new Error('Ошибка обновления пользователя');
					}
					return this.transformBackendToForm(result.data.updateUser);
				}),
			);
	}

	/**
	 * Удаление пользователя
	 */
	deleteUser(id: number): Observable<boolean> {
		return this.apollo
			.mutate<DeleteUserResponse>({
				mutation: DELETE_USER,
				variables: { id },
			})
			.pipe(
				map(result => {
					if (result.data?.deleteUser === undefined) {
						throw new Error('Ошибка удаления пользователя');
					}
					return result.data.deleteUser;
				}),
			);
	}

	/**
	 * Преобразование данных из Backend в формат формы
	 */
	private transformBackendToForm(backend: UserResponse): UserFormData {
		return {
			id: backend.id,
			name: backend.name || '',
			name1c: backend.name1c || null,
			secondName: backend.secondName || null,
			lastName: backend.lastName || null,
			active: backend.active ?? true,
			departmentId: backend.departmentId || null,
			sectionId: backend.sectionId || null,
			accountId: backend.accountId || null,
			email: backend.email || null,
			phoneWork: backend.phoneWork || null,
			position: backend.position || null,
			showInListManager: backend.showInListManager ?? false,
			showInMonitor: backend.showInMonitor ?? false,
			showInContacts: backend.showInContacts ?? false,
			isFake: backend.isFake ?? false,
			userExts: backend.userExts || [],
			roles: backend.roles?.map(role => role.id) || [], // Преобразуем объекты ролей в массив ID
			accessDepartments: backend.accessDepartments?.map(dept => dept.id) || [], // Преобразуем объекты подразделений в массив ID
			photoFileId: backend.photoFileId || null,
		};
	}

	/**
	 * Преобразование данных формы в Input для создания/обновления
	 */
	private transformFormToInput(form: UserFormData): Omit<UserFormData, 'id'> {
		return {
			name: form.name,
			name1c: form.name1c || undefined,
			secondName: form.secondName || undefined,
			lastName: form.lastName || undefined,
			active: form.active ?? true,
			departmentId: form.departmentId || undefined,
			sectionId: form.sectionId || undefined,
			accountId: form.accountId || undefined,
			email: form.email || undefined,
			phoneWork: form.phoneWork || undefined,
			position: form.position || undefined,
			showInListManager: form.showInListManager ?? false,
			showInMonitor: form.showInMonitor ?? false,
			showInContacts: form.showInContacts ?? false,
			isFake: form.isFake ?? false,
			// Фильтруем userExts: передаем только заполненные элементы (с providerId)
			userExts: form.userExts
				?.filter(ext => ext.providerId !== null && ext.providerId !== undefined)
				.map(ext => ({
					id: ext.id || undefined, // Передаем id только если он есть
					ext: ext.ext || '',
					providerId: ext.providerId,
				})),
			roles: form.roles || [], // Передаем массив ID ролей
			accessDepartments: form.accessDepartments || [], // Передаем массив ID подразделений доступа
			photoFileId: form.photoFileId || null, // Передаем ID файла фото
		};
	}
}
