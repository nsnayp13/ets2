import { EntityRepository } from '@mikro-orm/postgresql';
import { LeadEntity } from './entities/lead.entity';

export class LeadRepository extends EntityRepository<LeadEntity> {}
