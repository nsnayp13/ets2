import { EntityRepository } from '@mikro-orm/postgresql';
import { BasketEntity } from './basket.entity';

export class BasketRepository extends EntityRepository<BasketEntity> {}
