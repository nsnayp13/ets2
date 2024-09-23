import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {PaymentSchedule} from './PaymentSchedule';

@Entity()
export class PaymentDoc {
  [OptionalProps]?: 'relatedSum';

  @PrimaryKey()
  id!: number;

  @Property()
  docHexId!: string;

  @ManyToOne({entity: () => PaymentSchedule,})
  paymentSchedule!: PaymentSchedule;

  @Property()
  appointment!: number;

  @Property({columnType: 'numeric', defaultRaw: '0'})
  relatedSum!: string;

  @Property({length: 8})
  contractorCode!: string;
}
