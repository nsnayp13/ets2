import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';
import { UserEntity } from '@ets/service';

export interface RequestContextData {
	user: UserEntity | null;
}

@Injectable()
export class RequestContextService {
	private readonly als = new AsyncLocalStorage<RequestContextData>();

	/**
	 * Запускает функцию в контексте с данными пользователя
	 */
	run<T>(data: RequestContextData, fn: () => T): T {
		return this.als.run(data, fn);
	}

	/**
	 * Получает данные контекста (пользователь)
	 */
	getContext(): RequestContextData | undefined {
		return this.als.getStore();
	}

	/**
	 * Получает пользователя из контекста
	 */
	getUser(): UserEntity | null {
		return this.als.getStore()?.user || null;
	}
}
