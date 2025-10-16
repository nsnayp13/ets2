import { EntityRepository } from '@mikro-orm/postgresql';
import { SectionEntity } from './section.entity';

export class SectionRepository extends EntityRepository<SectionEntity> {}
