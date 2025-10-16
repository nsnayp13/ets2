import { EntityRepository } from '@mikro-orm/postgresql';
import { DepartmentEntity } from './department.entity';

export class DepartmentRepository extends EntityRepository<DepartmentEntity> {}
