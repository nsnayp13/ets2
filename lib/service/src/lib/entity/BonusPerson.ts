import { Entity, ManyToOne, OneToOne, OptionalProps, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { ContactPerson } from './ContactPerson';
import { ContactPersonPhone } from './ContactPersonPhone';

@Entity()
export class BonusPerson {
  [OptionalProps]?: 'approved' | 'dateCreate';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @OneToOne({ entity: () => ContactPerson, ref: true, inversedBy: 'bonusPerson' })
  contactPerson!: Ref<ContactPerson>;

  @Property({ length: 6, defaultRaw: 'now()' })
  dateCreate!: Date;

  @Property({ default: false })
  approved: boolean = false;

  @ManyToOne({ entity: () => ContactPersonPhone, ref: true })
  phone!: Ref<ContactPersonPhone>;
}
