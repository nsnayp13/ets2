import { EntityRepository } from '@mikro-orm/postgresql';
import { AddressEntity } from './address.entity';

export class AddressRepository extends EntityRepository<AddressEntity> {}
