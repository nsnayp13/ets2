import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyRealizationEntity } from './loyalty-realization.entity';

export class LoyaltyRealizationRepository extends EntityRepository<LoyaltyRealizationEntity> {}
