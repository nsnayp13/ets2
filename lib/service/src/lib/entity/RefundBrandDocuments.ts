import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { RefundBrandResponsible } from './RefundBrandResponsible';

@Entity()
export class RefundBrandDocuments {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'text' })
  filename!: string;

  @Property({ columnType: 'text' })
  ext!: string;

  @ManyToOne({ entity: () => RefundBrandResponsible, fieldName: 'refund_brand_responsible' })
  refundBrandResponsible!: RefundBrandResponsible;
}
