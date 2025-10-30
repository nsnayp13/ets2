import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, CallRepository, CallFilterType } from '@ets/service';
import { CallFilterInputClientCtx } from '../model/call-filter.input';

type CallsByClientKey = {
	clientId: number;
	filter?: CallFilterInputClientCtx | null;
};

@Injectable()
export class CallDataLoader {
	private callsByClientLoader: DataLoader<CallsByClientKey, CallEntity[]>;

	constructor(
		private readonly em: EntityManager,
		private readonly callRepository: CallRepository,
	) {
		this.callsByClientLoader = new DataLoader<CallsByClientKey, CallEntity[]>(
			async (keys: readonly CallsByClientKey[]) => {
				const clientIds = keys.map(k => k.clientId);
				const filter = keys[0]?.filter;

				const serviceFilter: CallFilterType = {
					...filter,
					clientIds: [...clientIds],
				};

				const calls = await this.callRepository.filter(serviceFilter);

				// Популировать связи для дальнейших мапперов при необходимости
				if (calls && calls.length > 0) {
					await this.em.populate(calls, ['client', 'user']);
				}

				const map = new Map<number, CallEntity[]>();
				for (const call of calls) {
					const callClientId = call.client?.id;
					if (callClientId) {
						if (!map.has(callClientId)) map.set(callClientId, []);
						map.get(callClientId).push(call);
					}
				}

				return keys.map(k => map.get(k.clientId) || []);
			},
		);
	}

	callsByClient() {
		return this.callsByClientLoader;
	}
}
