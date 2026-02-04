import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { MeetingEntity } from '@ets/service';

/**
 * Client Meeting Last Date DataLoader - дата создания последней встречи клиента
 *
 * @description Батчит clientIds и возвращает максимальную `dateCreate` встречи по каждому клиенту.
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientMeetingLastDateDataLoader {
	private meetingLastDateLoader: DataLoader<number, Date | null>;

	constructor(private readonly em: EntityManager) {
		this.meetingLastDateLoader = new DataLoader<number, Date | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Запрашиваем встречи по списку клиентов
				const meetings = await this.em.find(MeetingEntity, {
					client: { id: { $in: [...clientIds] } },
				});

				// Группируем по clientId и берём максимальную дату
				const dateMap = new Map<number, Date | null>();
				for (const meeting of meetings) {
					const clientId = meeting.client?.id as number | undefined;
					const dt = meeting.dateCreate ?? null;
					if (!clientId || !dt) continue;
					const prev = dateMap.get(clientId);
					if (!prev || dt > prev) {
						dateMap.set(clientId, dt);
					}
				}

				return clientIds.map(id => dateMap.get(id) ?? null);
			},
		);
	}

	meetingLastDateCreate(): DataLoader<number, Date | null> {
		return this.meetingLastDateLoader;
	}
}
