import { EntityRepository } from '@mikro-orm/postgresql';
import { TaskTypeEntity } from './task-type.entity';

export class TaskTypeRepository extends EntityRepository<TaskTypeEntity> {}
