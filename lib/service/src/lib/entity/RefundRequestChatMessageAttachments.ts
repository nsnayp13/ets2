import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {RefundRequestChatMessages} from './RefundRequestChatMessages';

@Entity()
export class RefundRequestChatMessageAttachments {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => RefundRequestChatMessages,})
  refundRequestMessage!: RefundRequestChatMessages;

  @Property()
  filename!: string;

  @Property()
  filepath!: string;
}
