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
	 * Обновление существующего пользователя.
	 * В input попадают только поля, переданные в data (реально изменённые) — тогда бэкенд не перезатирает остальные.
	 */
	updateUser(data: UserFormData): Observable<UserFormData> {
		const input: Record<string, unknown> = { id: data.id };
		const optionalKeys: (keyof UserFormData)[] = [
			'name',
			'name1c',
			'secondName',
			'lastName',
			'active',
			'departmentId',
			'sectionId',
			'accountId',
			'email',
			'phoneWork',
			'position',
			'showInListManager',
			'showInMonitor',
			'showInContacts',
			'isFake',
			'userExts',
			'roles',
			'accessDepartments',
			'photoFileId',
			'phonesLinked',
		];
		for (const key of optionalKeys) {
			if (data[key] === undefined) continue;
			if (key === 'userExts') {
				input[key] = data.userExts
					?.filter(ext => ext.providerId !== null && ext.providerId !== undefined)
					.map(ext => ({
						id: ext.id || undefined,
						ext: ext.ext || '',
						providerId: ext.providerId,
					}));
			} else if (key === 'phonesLinked') {
				input[key] = this.phonesLinkedStringsToNumbers(data.phonesLinked);
			} else {
				input[key] = key === 'photoFileId' ? (data.photoFileId ?? null) : data[key];
			}
		}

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
			phonesLinked: (backend.phonesLinked ?? []).map(n => String(n)), // Номера телефонов для отображения в форме
		};
	}

	/**
	 * Преобразует номера телефонов из формы (строки) в массив чисел для API (только цифры).
	 */
	private phonesLinkedStringsToNumbers(
		phones: string[] | null | undefined,
	): number[] | undefined {
		if (!Array.isArray(phones)) return undefined;
		return phones
			.map(s => (typeof s === 'string' ? s.replace(/\D/g, '') : ''))
			.filter(digits => digits.length > 0)
			.map(digits => Number(digits))
			.filter((n): n is number => !Number.isNaN(n));
	}

	/**
	 * Данные формы, преобразованные в формат API (phonesLinked — числа для бэка).
	 */
	private transformFormToInput(
		form: UserFormData,
	): Omit<UserFormData, 'id' | 'phonesLinked'> & { phonesLinked?: number[] | null } {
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
			phonesLinked: this.phonesLinkedStringsToNumbers(form.phonesLinked),
		};
	}
}
