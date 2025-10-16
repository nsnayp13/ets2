import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyEntity } from './loyalty.entity';

export class LoyaltyRepository extends EntityRepository<LoyaltyEntity> {}
