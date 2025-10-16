import { EntityRepository } from '@mikro-orm/postgresql';
import { ContactPhoneEntity } from './contact-phone.entity';

export class ContactPhoneRepository extends EntityRepository<ContactPhoneEntity> {}
