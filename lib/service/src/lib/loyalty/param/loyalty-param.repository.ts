import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyParamEntity } from './loyalty-param.entity';

export class LoyaltyParamRepository extends EntityRepository<LoyaltyParamEntity> {}
