import { EntityRepository } from '@mikro-orm/postgresql';
import { ItemStatusEntity } from './item-status.entity';

export class ItemStatusRepository extends EntityRepository<ItemStatusEntity> {}
