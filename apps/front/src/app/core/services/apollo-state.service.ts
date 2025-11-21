import {
	Injectable,
	PLATFORM_ID,
	inject,
	ApplicationRef,
	TransferState,
	makeStateKey,
} from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { first } from 'rxjs/operators';
import { NormalizedCacheObject } from '@apollo/client/core';

export const APOLLO_STATE = makeStateKey<NormalizedCacheObject>('apollo.state');

/**
 * Сервис для извлечения состояния Apollo кеша на сервере
 * и сохранения его в TransferState для передачи на клиент
 */
@Injectable({
	providedIn: 'root',
})
export class ApolloStateService {
	private readonly apollo = inject(Apollo);
	private readonly transferState = inject(TransferState);
	private readonly platformId = inject(PLATFORM_ID);
	private readonly appRef = inject(ApplicationRef);

	constructor() {
		// Автоматически извлекаем состояние кеша на сервере после стабилизации приложения
		if (isPlatformServer(this.platformId)) {
			// Ждем стабилизации приложения (завершения всех асинхронных операций)
			this.appRef.isStable.pipe(first(isStable => isStable === true)).subscribe(() => {
				// Извлекаем состояние кеша сразу после стабилизации
				// setTimeout не нужен, так как isStable уже гарантирует завершение всех запросов
				this.extractApolloState();
			});
		}
	}

	private extractApolloState(): void {
		try {
			if (this.apollo.client?.cache) {
				const state = this.apollo.client.cache.extract();
				if (state && Object.keys(state).length > 0) {
					this.transferState.set(APOLLO_STATE, state);
				}
			}
		} catch {
			// Игнорируем ошибки извлечения кэша - не критично для работы приложения
		}
	}
}
