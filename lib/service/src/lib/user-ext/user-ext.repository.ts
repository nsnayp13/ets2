import { EntityRepository } from '@mikro-orm/postgresql';
import { UserExtEntity } from './user-ext.entity';

export class UserExtRepository extends EntityRepository<UserExtEntity> {}
