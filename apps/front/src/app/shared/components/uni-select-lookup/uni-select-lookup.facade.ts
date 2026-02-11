import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import { GetItemQuery, GetItemsQuery } from './uni-select-lookup.types';

/**
 * Фасад для GraphQL запросов lookup компонента
 * Обеспечивает слабую связанность между компонентом и GraphQL
 */
@Injectable({
	providedIn: 'root',
})
export class UniSelectLookupFacade {
	private readonly apollo = inject(Apollo);

	/**
	 * Получить элемент по ID
	 */
	getById<TItem = unknown>(query: GetItemQuery<TItem>): Observable<TItem | null> {
		return this.apollo
			.query<Record<string, TItem | null>, { id: number }>({
				query: query.query,
				variables: query.variables,
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					// Apollo возвращает { data: { queryName: result } }
					// Получаем первый ключ объекта data (например, 'user', 'client', 'brand')
					const data = result.data || {};
					const keys = Object.keys(data);
					if (keys.length === 0) {
						return null;
					}
					const key = keys[0];
					const value = data[key];
					return (value ?? null) as TItem | null;
				}),
			);
	}

	/**
	 * Поиск элементов по фильтру
	 */
	search<TItem = unknown, TFilter = Record<string, unknown>>(
		query: GetItemsQuery<TItem, TFilter>,
	): Observable<TItem[]> {
		return this.apollo
			.query<Record<string, TItem[]>, { filter: TFilter }>({
				query: query.query,
				variables: query.variables,
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					// Apollo возвращает { data: { queryName: result[] } }
					// Получаем первый ключ объекта data (например, 'users', 'clients', 'brands')
					const data = result.data || {};
					const keys = Object.keys(data);
					if (keys.length === 0) {
						return [];
					}
					const key = keys[0];
					const value = data[key];
					return (Array.isArray(value) ? value : []) as TItem[];
				}),
			);
	}
}
