import { EntityRepository } from '@mikro-orm/postgresql';
import { CallProviderEntity } from './call-provider.entity';

export class CallProviderRepository extends EntityRepository<CallProviderEntity> {}
