import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class RealizationReceivableInfo {
  @PrimaryKey()
  realizationIdrref!: Buffer;

  @Property({ length: 6, nullable: true })
  dateSendInfo?: Date;

  @Property({ columnType: 'text', nullable: true })
  comment?: string;

  @Property({ columnType: 'date', nullable: true })
  dateDeferredPayment?: string;
}
