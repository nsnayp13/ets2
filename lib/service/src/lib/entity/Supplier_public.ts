import { Collection, Entity, ManyToMany, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { DCurrency } from './DCurrency';
import { Requisite } from './Requisite';
import { User } from './User';

@Entity({ tableName: 'supplier' })
export class Supplier_Public {
  [OptionalProps]?: 'currency' | 'dateChange' | 'isImport' | 'isPrepayment' | 'isWarehouse';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ length: 6, defaultRaw: 'now()' })
  dateChange!: Date;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @ManyToOne({ entity: () => DCurrency, fieldName: 'currency', default: 'RUB' })
  currency!: DCurrency;

  @Property({ nullable: true })
  defermentPayment?: number;

  @Property({ nullable: true })
  shipment?: number;

  @Property({ nullable: true })
  customs?: number;

  @Property({ columnType: 'numeric', nullable: true })
  baseDuty?: string;

  @Property({ columnType: 'int8', nullable: true })
  companyId?: string;

  @ManyToOne({ entity: () => User, nullable: true })
  user?: User;

  @Property({ default: true })
  isWarehouse: boolean = true;

  @Property({ default: false })
  isPrepayment: boolean = false;

  @Property({ columnType: 'numeric', nullable: true })
  creditLimit?: string;

  @Property({ columnType: 'numeric', nullable: true })
  orderSum?: string;

  @Property({ default: false })
  isImport: boolean = false;

  @Property({ length: 255, nullable: true })
  name?: string;

  @ManyToMany({
    entity: () => Requisite,
    pivotTable: 'suplier_contractor',
    joinColumn: 'suplier_id',
    inverseJoinColumn: 'contractor_id',
  })
  suplierContractor = new Collection<Requisite>(this);
}
