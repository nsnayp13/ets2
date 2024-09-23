import { Entity, ManyToOne, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { ContactPerson } from './ContactPerson';

@Entity({ schema: 'cstmr' })
export class ContactPersonPhone {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => ContactPerson, nullable: true, ref: true })
  contactPerson?: Ref<ContactPerson>;

  @Property({ columnType: 'int8', nullable: true })
  phoneNumber?: string;

  @Property({ nullable: true })
  ext?: string;

  @Property({ nullable: true, default: false })
  bonus?: boolean = false;
}
