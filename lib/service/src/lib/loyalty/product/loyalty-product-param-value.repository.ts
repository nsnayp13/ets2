import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyProductParamValueEntity } from './loyalty-product-param-value.entity';

export class LoyaltyProductParamValueRepository extends EntityRepository<LoyaltyProductParamValueEntity> {}
