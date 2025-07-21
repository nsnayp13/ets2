import { ApolloLink, Observable, Operation, NextLink, FetchResult } from '@apollo/client/core';
import { OfflineService } from '../services/offline.service';
import { print } from 'graphql';

export class OfflineLink extends ApolloLink {
	constructor(private offlineService: OfflineService) {
		super();
	}

	override request(operation: Operation, forward: NextLink): Observable<FetchResult> {
		return new Observable(observer => {
			// Генерируем ключ кэша для GraphQL операции
			const cacheKey = this.generateGraphQLCacheKey(operation);

			// Если мы в оффлайн режиме
			if (!this.offlineService.isOnline()) {
				const cachedData = this.offlineService.getCachedData(cacheKey);

				if (cachedData) {
					observer.next({ data: cachedData });
					observer.complete();
					return;
				}

				// Если нет кэшированных данных
				if (
					operation.query.definitions.some(
						def => def.kind === 'OperationDefinition' && def.operation === 'query',
					)
				) {
					// Для query возвращаем ошибку об отсутствии данных
					observer.error(
						new Error(
							`Нет кэшированных данных для запроса: ${operation.operationName}`,
						),
					);
				} else {
					// Для mutation/subscription возвращаем ошибку о недоступности сети
					observer.error(
						new Error(
							`Операция недоступна в оффлайн режиме: ${operation.operationName}`,
						),
					);
				}
				return;
			}

			// В онлайн режиме выполняем обычный запрос
			const subscription = forward(operation).subscribe({
				next: result => {
					// Кэшируем успешные результаты query операций
					if (
						result.data &&
						operation.query.definitions.some(
							def => def.kind === 'OperationDefinition' && def.operation === 'query',
						)
					) {
						this.offlineService.cacheData(cacheKey, result.data);
					}
					observer.next(result);
				},
				error: error => {
					// При ошибке пытаемся использовать кэш для query операций
					if (
						operation.query.definitions.some(
							def => def.kind === 'OperationDefinition' && def.operation === 'query',
						)
					) {
						const cachedData = this.offlineService.getCachedData(cacheKey);

						if (cachedData) {
							observer.next({
								data: cachedData,
								errors: [
									{
										message: 'Данные получены из кэша из-за ошибки сети',
										extensions: { code: 'CACHE_FALLBACK' },
									},
								],
							});
							observer.complete();
							return;
						}
					}

					observer.error(error);
				},
				complete: () => {
					observer.complete();
				},
			});

			// Возвращаем функцию отписки
			return () => {
				subscription.unsubscribe();
			};
		});
	}

	/**
	 * Генерирует ключ кэша для GraphQL операции
	 */
	private generateGraphQLCacheKey(operation: Operation): string {
		const query = print(operation.query);
		const variables = operation.variables || {};

		// Создаем уникальный ключ на основе операции и переменных
		const operationName = operation.operationName || 'UnnamedOperation';
		const variablesHash = this.hashObject(variables);
		const queryHash = this.hashString(query);

		return `graphql:${operationName}:${queryHash}:${variablesHash}`;
	}

	/**
	 * Хэширует объект переменных
	 */
	private hashObject(obj: unknown): string {
		const sortedObj = this.sortObjectKeys(obj);
		return this.hashString(JSON.stringify(sortedObj));
	}

	/**
	 * Сортирует ключи объекта для консистентного хэширования
	 */
	private sortObjectKeys(obj: unknown): unknown {
		if (obj === null || typeof obj !== 'object') {
			return obj;
		}

		if (Array.isArray(obj)) {
			return obj.map(item => this.sortObjectKeys(item));
		}

		const sortedKeys = Object.keys(obj as Record<string, unknown>).sort();
		const result: Record<string, unknown> = {};

		for (const key of sortedKeys) {
			result[key] = this.sortObjectKeys((obj as Record<string, unknown>)[key]);
		}

		return result;
	}

	/**
	 * Простая хэш-функция для строк
	 */
	private hashString(str: string): string {
		let hash = 0;
		for (let i = 0; i < str.length; i++) {
			const char = str.charCodeAt(i);
			hash = (hash << 5) - hash + char;
			hash = hash & hash; // Преобразуем в 32-битное число
		}
		return Math.abs(hash).toString(36);
	}
}
