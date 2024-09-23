import {
  Collection,
  Entity,
  ManyToOne,
  OneToMany,
  OneToOne,
  OptionalProps,
  PrimaryKey,
  Property,
  Ref,
} from '@mikro-orm/core';
import { BonusPerson } from './BonusPerson';
import { Company } from './Company';
import { CompanyDepartmentContactPerson } from './CompanyDepartmentContactPerson';
import { ContactPersonPhone } from './ContactPersonPhone';

@Entity({ schema: 'cstmr' })
export class ContactPerson {
  [OptionalProps]?: 'enabled';

  @PrimaryKey()
  id!: number;

  @Property({ length: 100, nullable: true })
  name?: string;

  @Property({ length: 100, nullable: true })
  secondName?: string;

  @Property({ length: 100, nullable: true })
  lastName?: string;

  /**@deprecated */
  @ManyToOne({ entity: () => Company, nullable: true, index: 'contactPersonCompanyIdx' })
  company?: Ref<Company>;

  @Property({ length: 150, nullable: true })
  position?: string;

  /**@deprecated */
  @Property({ nullable: true })
  bxId?: number;

  /**@deprecated */
  @Property({ nullable: true, default: false })
  bonusEnabled?: boolean = false;
  /**@deprecated */
  @Property({ length: 6, nullable: true })
  bonusStart?: Date;
  /**@deprecated */
  @Property({ nullable: true, default: false })
  bonusApproved?: boolean = false;

  @Property({ columnType: 'date', nullable: true })
  birthday?: string;

  @Property({ nullable: true })
  remindBirthday?: boolean;

  @Property({ columnType: 'int2', nullable: true })
  remindBefore?: number;
  /**@deprecated  bonus*/
  @Property({ default: true })
  enabled: boolean = true;

  @OneToOne({ entity: () => CompanyDepartmentContactPerson, ref: true, mappedBy: 'contactPerson' })
  companyDepartmentContact?: Ref<CompanyDepartmentContactPerson>;

  @OneToMany(() => ContactPersonPhone, (phone) => phone.contactPerson)
  phones = new Collection<ContactPersonPhone>(this);

  @OneToOne({ entity: () => BonusPerson, ref: true, mappedBy: 'contactPerson' })
  bonusPerson!: Ref<BonusPerson>;
}
