import { EntityRepository } from '@mikro-orm/postgresql';
import { PartnerPeriodTypeEntity } from './partner-period-type.entity';

export class PartnerPeriodTypeRepository extends EntityRepository<PartnerPeriodTypeEntity> {}
