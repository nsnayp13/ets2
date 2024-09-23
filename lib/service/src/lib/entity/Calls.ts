import { Entity, Index, ManyToOne, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';
import { User } from './User';

@Entity({ schema: 'cstmr', tableName: 'calls' })
export class Call {
  @Property({ nullable: true })
  bitrixUserId?: number;

  @Index({ name: 'calls_idx_number' })
  @Property({ columnType: 'int8', nullable: true })
  phoneNumber?: string;

  @Index({ name: 'calls_idx_dc' })
  @Property({ length: 6, nullable: true })
  dc?: Date;

  @Property({ nullable: true })
  incoming?: boolean;

  @Property({ nullable: true })
  temp?: boolean;

  @Property({ nullable: true })
  duration?: number;

  @Property({ nullable: true })
  status?: number;

  @Property({ nullable: true })
  statusCode?: number;

  @Property({ nullable: true })
  providerId?: number;

  @Property({ columnType: 'text', nullable: true })
  linkRecord?: string;

  @Property({ nullable: true })
  idOld?: number;

  @Property({ nullable: true })
  ext?: number;

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ nullable: true, default: true })
  recordFetched?: boolean = true;

  @ManyToOne({ entity: () => User, nullable: true, ref: true })
  user?: Ref<User>;

  @Property({ nullable: true })
  beelineRecordId?: number;

  @Property({ columnType: 'text', nullable: true })
  params?: string;

  @ManyToOne({ entity: () => CompanyDepartment, nullable: true, ref: true })
  companyDepartment?: Ref<CompanyDepartment>;
}
