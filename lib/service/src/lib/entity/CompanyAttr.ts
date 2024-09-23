import {Entity, OneToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Company} from './Company';

@Entity({schema: 'cstmr'})
export class CompanyAttr {
  [OptionalProps]?:
    | 'autopark'
    | 'dealer'
    | 'hasSklad'
    | 'online'
    | 'recruiting'
    | 'resale'
    | 'shop'
    | 'shopMany'
    | 'sklad'
    | 'specialTech'
    | 'sto'
    | 'tenderer'
    | 'transporter';

  @OneToOne({entity: () => Company, unique: 'company_attr_idx'})
  company!: Company;

  @Property({default: false})
  shop: boolean = false;

  @PrimaryKey()
  id!: number;

  @Property({default: false})
  shopMany: boolean = false;

  @Property({default: false})
  sto: boolean = false;

  @Property({default: false})
  transporter: boolean = false;

  @Property({default: false})
  sklad: boolean = false;

  @Property({default: false})
  tenderer: boolean = false;

  @Property({default: false})
  hasSklad: boolean = false;

  @Property({default: false})
  online: boolean = false;

  @Property({default: false})
  recruiting: boolean = false;

  @Property({default: false})
  specialTech: boolean = false;

  @Property({default: false})
  dealer: boolean = false;

  @Property({default: false})
  autopark: boolean = false;

  @Property({default: false})
  resale: boolean = false;
}
