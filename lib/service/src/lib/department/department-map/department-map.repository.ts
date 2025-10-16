import { EntityRepository } from '@mikro-orm/postgresql';
import { DepartmentMapEntity } from './department-map.entity';

export class DepartmentMapRepository extends EntityRepository<DepartmentMapEntity> {}
