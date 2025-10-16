import { EntityRepository } from '@mikro-orm/postgresql';
import { OrderEntity } from './order.entity';

export class OrderRepository extends EntityRepository<OrderEntity> {}
