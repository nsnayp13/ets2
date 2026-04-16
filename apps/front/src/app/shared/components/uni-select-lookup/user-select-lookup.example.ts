/**
 * Пример использования uni-select-lookup компонента для выбора пользователей
 *
 * @example
 * ```typescript
 * import { Component } from '@angular/core';
 * import { UserOutput, UserFilterInput } from '@common/back-gql/graphql';
 * import { UniSelectLookupComponent, LookupConfig } from './uni-select-lookup.component';
 * import { GET_USER_LOOKUP, GET_USERS_LOOKUP } from './users-select-lookup.graphql';
 *
 * @Component({
 *   selector: 'app-user-selector',
 *   standalone: true,
 *   imports: [UniSelectLookupComponent],
 *   template: `
 *     <ets-uni-select-lookup
 *       entityType="user"
 *       [config]="userLookupConfig"
 *       [getItemQuery]="getUserQuery"
 *       [getItemsQuery]="getUsersQuery"
 *       [(ngModel)]="selectedUserId"
 *     ></ets-uni-select-lookup>
 *   `
 * })
 * export class UserSelectorComponent {
 *   selectedUserId: number | null = null;
 *
 *   // Конфигурация lookup
 *   userLookupConfig: LookupConfig<UserFilterInput> = {
 *     minSearchLength: 3,
 *     debounceTime: 300,
 *     placeholder: 'Выберите пользователя',
 *     filterPlaceholder: 'Введите минимум 3 символа для поиска по имени или email...',
 *     labelFn: (user: UserOutput) => {
 *       const parts = [
 *         user.fullName || user.shortName,
 *         user.email,
 *         user.department?.title,
 *       ].filter(Boolean);
 *       return parts.join(' · ') || `Пользователь #${user.id}`;
 *     },
 *     idFn: (user: UserOutput) => user.id,
 *     createFilterFromSearch: (searchText: string) => ({
 *       // Можно добавить поиск по имени, email и т.д.
 *       // В зависимости от бэкенда
 *     }),
 *     baseFilter: {
 *       active: true, // Только активные пользователи
 *     },
 *   };
 *
 *   // Запрос для получения одного пользователя
 *   getUserQuery = {
 *     query: GET_USER_LOOKUP,
 *     variables: { id: 0 }, // Будет заменено компонентом
 *   };
 *
 *   // Запрос для получения списка пользователей
 *   getUsersQuery = {
 *     query: GET_USERS_LOOKUP,
 *     variables: { filter: {} }, // Будет заменено компонентом
 *   };
 * }
 * ```
 */

import { UserOutput, UserFilterInput } from '@common/back-gql/graphql';
import { LookupConfig, GetItemQuery, GetItemsQuery } from './uni-select-lookup.types';
import { GET_USER_LOOKUP, GET_USERS_LOOKUP } from './users-select-lookup.graphql';

/**
 * Фабрика для создания конфигурации lookup пользователей
 */
/** Фамилия и имя (без email). */
export function formatUserDisplayName(user: UserOutput): string {
	const last = user.lastName?.trim() ?? '';
	const first = user.name?.trim() ?? '';
	if (last || first) {
		return [last, first].filter(Boolean).join(' ');
	}
	return (
		user.fullName?.trim() ||
		user.shortName?.trim() ||
		`Пользователь #${user.id}`
	);
}

export function createUserLookupConfig(
	options?: Partial<LookupConfig<UserOutput>>,
): LookupConfig<UserOutput> {
	return {
		minSearchLength: 3,
		debounceTime: 300,
		placeholder: 'Выберите пользователя',
		filterPlaceholder: 'Введите минимум 3 символа для поиска по фамилии или имени...',
		labelFn: (user: UserOutput) => formatUserDisplayName(user),
		subtitleFn: (user: UserOutput) => user.department?.title?.trim() || undefined,
		idFn: (user: UserOutput) => user.id,
		createFilterFromSearch: (_searchText: string) => {
			// Базовый фильтр для поиска
			// Можно расширить в зависимости от бэкенда
			return {} as UserFilterInput;
		},
		baseFilter: {
			active: true, // Только активные пользователи
		},
		...options,
	};
}

/**
 * Фабрика для создания запроса одного пользователя
 */
export function createGetUserQuery(): GetItemQuery<UserOutput> {
	return {
		query: GET_USER_LOOKUP,
		variables: { id: 0 }, // Будет заменено компонентом
	};
}

/**
 * Фабрика для создания запроса списка пользователей
 */
export function createGetUsersQuery(
	baseFilter?: UserFilterInput,
): GetItemsQuery<UserOutput, UserFilterInput> {
	return {
		query: GET_USERS_LOOKUP,
		variables: { filter: baseFilter || {} },
	};
}
