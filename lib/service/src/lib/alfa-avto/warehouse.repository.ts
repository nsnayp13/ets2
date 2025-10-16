import { EntityRepository } from '@mikro-orm/postgresql';
import { WarehouseEntity } from './warehouse.entity';

export class WarehouseRepository extends EntityRepository<WarehouseEntity> {}
