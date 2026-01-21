import { ClientAnalysEntity } from '@ets/service';
import { ClientAnalysOutput } from '../model/client-analys.output';

/**
 * ClientAnalys Output Mapper
 *
 * @description Синхронный маппер для преобразования Entity → Output.
 * Преобразует FK связи в ID поля.
 */
export class ClientAnalysOutputMapper {
	entityToOutput(entity: ClientAnalysEntity): ClientAnalysOutput {
		return {
			id: entity.id,
			clientId: entity.client.id,
			status: entity.status,
			result: entity.result ?? null,
			scope: entity.scope ?? null,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt ?? null,
		};
	}

	entitiesToOutputs(entities: ClientAnalysEntity[]): ClientAnalysOutput[] {
		return entities.map(entity => this.entityToOutput(entity));
	}
}
