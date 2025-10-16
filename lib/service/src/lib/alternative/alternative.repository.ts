import { EntityRepository } from '@mikro-orm/postgresql';
import { AlternativeEntity } from './alternative.entity';

export class AlternativeRepository extends EntityRepository<AlternativeEntity> {}
