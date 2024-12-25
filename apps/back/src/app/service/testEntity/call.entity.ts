import {Entity, Index, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {UserEntity} from "../user/user.entity";
import {ClientEntity} from "../entity/client.entity";


@Entity({schema: 'cstmr', tableName: 'calls'})
export class CallEntity {
  @Property({nullable: true})
  bitrixUserId?: number;

  @Index({name: 'calls_idx_number'})
  @Property({columnType: 'int8', nullable: true})
  phoneNumber?: string;

  @Index({name: 'calls_idx_dc'})
  @Property({length: 6, nullable: true})
  dc?: Date;

  @Property({nullable: true})
  incoming?: boolean;

  @Property({nullable: true})
  temp?: boolean;

  @Property({nullable: true})
  duration?: number;

  @Property({nullable: true})
  status?: number;

  @Property({nullable: true})
  statusCode?: number;

  @Property({nullable: true})
  providerId?: number;

  @Property({columnType: 'text', nullable: true})
  linkRecord?: string;

  @Property({nullable: true})
  idOld?: number;

  @Property({nullable: true})
  ext?: number;

  @PrimaryKey({columnType: 'int8'})
  id!: number;

  @Property({nullable: true, default: true})
  recordFetched?: boolean = true;

  @ManyToOne({entity: () => UserEntity, nullable: true})
  user: UserEntity | null;

  @Property({nullable: true})
  beelineRecordId?: number;

  @Property({columnType: 'text', nullable: true})
  params?: string;

  @ManyToOne({entity: () => ClientEntity, nullable: true, fieldName: 'company_department_id'})
  companyDepartment?: ClientEntity;
}
