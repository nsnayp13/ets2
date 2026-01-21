import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyProductOfferEntity } from './loyalty-product-offer.entity';

export class LoyaltyProductOfferRepository extends EntityRepository<LoyaltyProductOfferEntity> {}
