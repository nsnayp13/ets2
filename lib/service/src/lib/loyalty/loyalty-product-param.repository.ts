import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyProductParamEntity } from './loyalty-product-param.entity';

export class LoyaltyProductParamRepository extends EntityRepository<LoyaltyProductParamEntity> {}
