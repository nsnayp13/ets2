import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { RealizationEntity } from '@ets/service';
import { FKDataLoader } from '../../loaders/universal.loader';

/**
 * Загрузка `ordr.realization` по PK (батч через {@link FKDataLoader}).
 * Используется в резолверах (например заявка на возврат → реализация → автор).
 */
@Injectable({ scope: Scope.REQUEST })
export class RealizationByIdDataLoader {
	constructor(private readonly fkDataLoader: FKDataLoader) {}

	byId(): DataLoader<number, RealizationEntity | null> {
		return this.fkDataLoader.create(RealizationEntity);
	}
}
