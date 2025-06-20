import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { DCurrency } from './DCurrency';
import { OrderSupplier } from './OrderSupplier';
import { Supplier_Public } from './Supplier_public';

@Entity()
export class PaymentSchedule {
	[OptionalProps]?: 'currency' | 'currencyRate' | 'isPaid' | 'paymentCustoms';

	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => OrderSupplier, nullable: true })
	orderSupplier?: OrderSupplier;

	@Property({ columnType: 'numeric', nullable: true })
	sumShipment?: string;

	@Property({ nullable: true })
	goodsReceiptHexId?: string;

	@Property({ columnType: 'numeric', nullable: true })
	payable?: string;

	@Property({ columnType: 'numeric', nullable: true })
	sumEtsCurrency?: string;

	@Property({ columnType: 'numeric', nullable: true })
	sumEts?: string;

	@Property({ columnType: 'numeric', nullable: true })
	sumTumenCurrency?: string;

	@Property({ columnType: 'numeric', nullable: true })
	sumTumen?: string;

	@Property({ columnType: 'numeric', nullable: true })
	cashTumen?: string;

	@Property({ columnType: 'numeric', nullable: true })
	subsidy?: string;

	@Property({ length: 255, nullable: true })
	numberInvoice?: string;

	@Property({ nullable: true })
	postponement?: number;

	@Property({ columnType: 'date', nullable: true })
	datePaymentPlan?: string;

	@Property({ columnType: 'date', nullable: true })
	datePaymentFact?: string;

	@Property({ columnType: 'numeric', nullable: true })
	sumPaymentFact?: string;

	@Property({ columnType: 'numeric', nullable: true })
	sumCustomsPlan?: string;

	@Property({ columnType: 'date', nullable: true })
	dateCustoms?: string;

	@Property({ default: false })
	paymentCustoms: boolean = false;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@ManyToOne({ entity: () => DCurrency, fieldName: 'currency', default: 'RUB' })
	currency!: DCurrency;

	@ManyToOne({ entity: () => Supplier_Public })
	supplier!: Supplier_Public;

	@Property({ columnType: 'date', nullable: true })
	datePayment?: string;

	@Property({ columnType: 'date' })
	dateDoc!: string;

	@Property({ default: false })
	isPaid: boolean = false;

	@Property({ columnType: 'numeric', defaultRaw: '1' })
	currencyRate!: string;
}
