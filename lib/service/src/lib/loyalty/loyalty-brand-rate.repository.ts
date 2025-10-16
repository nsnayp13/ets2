import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyBrandRateEntity } from './loyalty-brand-rate.entity';

export class LoyaltyBrandRateRepository extends EntityRepository<LoyaltyBrandRateEntity> {}
