import { EntityRepository } from '@mikro-orm/postgresql';
import { ContactEntity } from './contact.entity';

export class ContactRepository extends EntityRepository<ContactEntity> {}
