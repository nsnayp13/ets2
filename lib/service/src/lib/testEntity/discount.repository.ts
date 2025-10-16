import { EntityRepository } from '@mikro-orm/postgresql';
import { DiscountEntity } from './discount.entity';

export class DiscountRepository extends EntityRepository<DiscountEntity> {}
