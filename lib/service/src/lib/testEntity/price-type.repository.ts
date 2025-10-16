import { EntityRepository } from '@mikro-orm/postgresql';
import { PriceTypeEntity } from './price-type.entity';

export class PriceTypeRepository extends EntityRepository<PriceTypeEntity> {}
