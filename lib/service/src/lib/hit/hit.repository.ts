import { EntityRepository } from '@mikro-orm/postgresql';
import { HitEntity } from './hit.entity';

export class HitRepository extends EntityRepository<HitEntity> {}
