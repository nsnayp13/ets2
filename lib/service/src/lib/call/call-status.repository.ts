import { EntityRepository } from '@mikro-orm/postgresql';
import { CallStatusEntity } from './call-status.entity';

export class CallStatusRepository extends EntityRepository<CallStatusEntity> {}
