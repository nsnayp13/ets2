import { EntityRepository } from '@mikro-orm/postgresql';
import { CompanyStatusEntity } from './company-status.entity';

export class CompanyStatusRepository extends EntityRepository<CompanyStatusEntity> {}
