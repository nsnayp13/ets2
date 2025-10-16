import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyProductEntity } from './loyalty-product.entity';

export class LoyaltyProductRepository extends EntityRepository<LoyaltyProductEntity> {}
