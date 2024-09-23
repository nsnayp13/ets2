import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {Company} from './Company';

@Entity({schema: 'cstmr'})
export class CompanyPhone {
  @PrimaryKey()
  id!: number;

@ManyToOne({entity: () => Company,, nullable:
  true
}

)
company ? : Company;

@Property({columnType: 'int8', nullable: true})
phoneNumber ? : string;
}
