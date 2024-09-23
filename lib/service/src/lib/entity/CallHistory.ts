import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { CallStatus } from './CallStatus';

@Entity({ schema: 'cstmr' })
export class CallHistory {
  [OptionalProps]?: 'isClientNew';

  @Property({ columnType: 'int8', nullable: true })
  phoneNumber?: string;

  @Property({ columnType: 'text', nullable: true })
  recordReference?: string;

  @Property({ length: 100, nullable: true })
  userLogin?: string;

  @Property({ length: 6, nullable: true })
  dateCreate?: Date;

  @Property({ nullable: true })
  duration?: number;

  @Property({ columnType: 'int2', nullable: true })
  callTypeId?: number;

  @Property({ fieldName: 'UID', columnType: 'uuid', nullable: true })
  UID?: string;

  @ManyToOne({ entity: () => CallStatus, nullable: true })
  callStatus?: CallStatus;

  @Property({ nullable: true })
  ext?: number;

  @Property({ nullable: true })
  providerId?: number;

  @Property({ length: 255, nullable: true })
  externalId?: string;

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ nullable: true })
  assignManagerId?: number;

  @Property({ default: false })
  isClientNew: boolean = false;
}
