import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { UserEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable()
export class userDataLoader {
	private userLoader: DataLoader<number, UserEntity | null>;

	constructor(private em: EntityManager) {
		// Создаем лоадеры один раз в конструкторе
		this.userLoader = new DataLoader<number, UserEntity | null>(async (userIds: number[]) => {
			// Загружаем пользователей по их ID
			const users = await this.em.find(UserEntity, { id: { $in: userIds } });

			// Создаем мапу для быстрого поиска
			const userMap = new Map(users.map(user => [user.id, user]));

			// Возвращаем в том же порядке что и userIds
			return userIds.map(id => userMap.get(id) || null);
		});
	}

	user() {
		return this.userLoader;
	}
}
