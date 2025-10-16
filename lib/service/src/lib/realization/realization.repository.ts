import { EntityRepository } from '@mikro-orm/postgresql';
import { RealizationEntity } from './realization.entity';

export class RealizationRepository extends EntityRepository<RealizationEntity> {}
