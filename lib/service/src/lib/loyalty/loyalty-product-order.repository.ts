import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyProductOrderEntity } from './loyalty-product-order.entity';

export class LoyaltyProductOrderRepository extends EntityRepository<LoyaltyProductOrderEntity> {}
