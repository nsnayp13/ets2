import { EntityRepository } from '@mikro-orm/postgresql';
import { ProductTypeEntity } from './product-type.entity';

export class ProductTypeRepository extends EntityRepository<ProductTypeEntity> {}
