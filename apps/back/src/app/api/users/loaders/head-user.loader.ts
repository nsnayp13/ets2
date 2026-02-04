import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { UserEntity, UserRepository } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * HeadUserDataLoader - DataLoader для батчинга запросов ответственных пользователей
 *
 * @description DataLoader для оптимизации загрузки ответственных пользователей (headUser).
 * Батчит запросы по userId и возвращает соответствующих ответственных пользователей.
 * Выполняет один запрос для всех пользователей сразу, избегая N+1 проблемы.
 *
 * @example
 * ```typescript
 * // В резолвере
 * const headUser = await this.headUserDataLoader.headUser().load(user.id);
 * ```
 */
@Injectable({ scope: Scope.REQUEST })
export class HeadUserDataLoader {
	private headUserLoader: DataLoader<number, UserEntity | null>;

	constructor(
		private userRepo: UserRepository,
		private em: EntityManager,
	) {
		this.headUserLoader = new DataLoader<number, UserEntity | null>(
			async (userIds: readonly number[]) => {
				// Используем repository.filter для получения пользователей
				const users = await this.userRepo.filter({ ids: [...userIds] });

				// Populate связей section.userHead
				await this.em.populate(users, ['section.userHead']);

				// Создаем мапу для быстрого поиска
				const usersMap = new Map<number, UserEntity>();
				users.forEach(user => {
					usersMap.set(user.id, user);
				});

				// Возвращаем headUser для каждого userId в том же порядке
				return userIds.map(userId => {
					const user = usersMap.get(userId);
					return user?.section?.userHead || null;
				});
			},
		);
	}

	/**
	 * Получение DataLoader для ответственных пользователей
	 *
	 * @returns DataLoader<number, UserEntity | null> - DataLoader для батчинга запросов headUser
	 */
	headUser() {
		return this.headUserLoader;
	}
}
