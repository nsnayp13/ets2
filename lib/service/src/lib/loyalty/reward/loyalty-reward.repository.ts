import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyRewardEntity } from './loyalty-reward.entity';

export class LoyaltyRewardRepository extends EntityRepository<LoyaltyRewardEntity> {}
