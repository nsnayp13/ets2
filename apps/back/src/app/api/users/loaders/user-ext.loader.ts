import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { UserExtEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable({ scope: Scope.REQUEST })
export class UserExtDataLoader {
	private userExtsLoader: DataLoader<number, UserExtEntity[]>;

	constructor(private em: EntityManager) {
		this.userExtsLoader = new DataLoader<number, UserExtEntity[]>(
			async (userIds: readonly number[]) => {
				const userExts = await this.em.find(
					UserExtEntity,
					{ user: { id: { $in: [...userIds] } } },
					{ populate: ['provider'] },
				);

				const userExtsMap = new Map<number, UserExtEntity[]>();

				userExts.forEach(userExt => {
					const userId = userExt.user.id;
					if (!userExtsMap.has(userId)) {
						userExtsMap.set(userId, []);
					}
					userExtsMap.get(userId)?.push(userExt);
				});

				return userIds.map(id => userExtsMap.get(id) || []);
			},
		);
	}

	userExts() {
		return this.userExtsLoader;
	}
}
