import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { HitService } from '@ets/service';

/**
 * Батч `lastActive` по `clientId`: один SQL на всех клиентов запроса (см. {@link HitService.findLastHitDateByClientIds}).
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientLastActiveDataLoader {
	private readonly loader: DataLoader<number, Date | null>;

	constructor(private readonly hitService: HitService) {
		this.loader = new DataLoader<number, Date | null>(async (clientIds: readonly number[]) => {
			if (!clientIds.length) {
				return [];
			}
			const map = await this.hitService.findLastHitDateByClientIds([...clientIds]);
			return clientIds.map(id => map.get(id) ?? null);
		});
	}

	lastActiveAt(): DataLoader<number, Date | null> {
		return this.loader;
	}
}
