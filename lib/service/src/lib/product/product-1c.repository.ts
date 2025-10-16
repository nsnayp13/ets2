import { EntityRepository } from '@mikro-orm/postgresql';
import { Product1cEntity } from './product-1c.entity';

export class Product1cRepository extends EntityRepository<Product1cEntity> {}
