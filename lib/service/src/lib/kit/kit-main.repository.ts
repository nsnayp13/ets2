import { EntityRepository } from '@mikro-orm/postgresql';
import { KitMainEntity } from './kit-main.entity';

export class KitMainRepository extends EntityRepository<KitMainEntity> {}
