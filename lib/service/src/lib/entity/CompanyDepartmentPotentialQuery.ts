import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';
import {UserEntity} from './UserEntity';

@Entity({schema: 'cstmr'})
export class CompanyDepartmentPotentialQuery {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => CompanyDepartment,})
  companyDepartment!: CompanyDepartment;

  @Property()
  value!: number;

  @ManyToOne({entity: () => UserEntity,})
  user!: UserEntity;

  @Property({length: 6, defaultRaw: 'now()'})
  dateCreate!: Date;

  @Property({nullable: true})
  accepted?: boolean;

@ManyToOne({entity: () => UserEntity,, nullable:
  true
}

)
acceptedUser ? : UserEntity;

@Property({length: 6, nullable: true})
acceptedDate ? : Date;
}
