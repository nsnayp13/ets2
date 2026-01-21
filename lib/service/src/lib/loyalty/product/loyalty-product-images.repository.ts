import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyProductImagesEntity } from './loyalty-product-images.entity';

export class LoyaltyProductImagesRepository extends EntityRepository<LoyaltyProductImagesEntity> {}
