import { EntityRepository } from '@mikro-orm/postgresql';
import { KitEntity } from './kit.entity';

export class KitRepository extends EntityRepository<KitEntity> {}
