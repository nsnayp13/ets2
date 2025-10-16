import { EntityRepository } from '@mikro-orm/postgresql';
import { CrossGroupEntity } from './cross-group.entity';

export class CrossGroupRepository extends EntityRepository<CrossGroupEntity> {}
