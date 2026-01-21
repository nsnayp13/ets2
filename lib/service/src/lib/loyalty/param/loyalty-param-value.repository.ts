import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyParamValueEntity } from './loyalty-param-value.entity';

export class LoyaltyParamValueRepository extends EntityRepository<LoyaltyParamValueEntity> {}
