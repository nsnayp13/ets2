import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {RefundRequest} from './RefundRequest';

@Entity()
export class RefundRequestChatMessages {
  [OptionalProps]?: 'read';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => RefundRequest,})
  refundRequest!: RefundRequest;

  @Property({columnType: 'text'})
  text!: string;

  @Property({length: 6})
  dateCreate!: Date;

  @Property({default: false})
  read: boolean = false;

  @Property()
  userType!: string;

  @Property()
  userId!: number;
}
