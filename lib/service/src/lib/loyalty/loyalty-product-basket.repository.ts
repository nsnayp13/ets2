import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyProductBasketEntity } from './loyalty-product-basket.entity';

export class LoyaltyProductBasketRepository extends EntityRepository<LoyaltyProductBasketEntity> {}
