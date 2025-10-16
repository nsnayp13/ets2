import { EntityRepository } from '@mikro-orm/postgresql';
import { BrandEntity } from './brand.entity';

export class BrandRepository extends EntityRepository<BrandEntity> {}
