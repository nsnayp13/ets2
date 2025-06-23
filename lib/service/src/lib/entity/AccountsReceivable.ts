import { Entity, Index, PrimaryKey, Property, Unique } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
// @Unique({
//   name: 'accounts_receivable_idx',
//   properties: ['period', 'Recordertref', 'Recorderrref', 'contractorCode', 'dogName'],
// })
export class AccountsReceivable {
	@Property({ fieldName: '_recordertref', nullable: true })
	Recordertref?: Buffer;

	@Property({ fieldName: '_recorderrref', nullable: true })
	Recorderrref?: Buffer;

	@Index({ name: 'accounts_receivable_idx1' })
	@Property({ columnType: 'bpchar', length: 8, nullable: true })
	contractorCode?: unknown;

	@Property({ nullable: true })
	dogName?: string;

	@Property({ nullable: true })
	dogGen?: boolean;

	@Index({ name: 'accounts_receivable_idx2' })
	@Property({ nullable: true })
	businessTrans?: string;

	@Property({ length: 6, nullable: true })
	period?: Date;

	@Property({ nullable: true })
	debtPaymentTerm?: number;

	@Property({ length: 6, nullable: true })
	dueDate?: Date;

	@Property({ nullable: true })
	doc?: string;

	@Property({ nullable: true })
	departmentCode?: string;

	@Property({ columnType: 'numeric', nullable: true })
	debit?: string;

	@Property({ columnType: 'numeric', nullable: true })
	credit?: string;

	@Property({ columnType: 'numeric', nullable: true })
	creditTotal?: string;

	@Property({ columnType: 'numeric', nullable: true })
	balanceBeg?: string;

	@Property({ columnType: 'numeric', nullable: true })
	balanceEnd?: string;

	@Property({ columnType: 'numeric', nullable: true })
	debitAccum?: string;

	@Property({ columnType: 'numeric', nullable: true })
	creditAccum?: string;

	@Property({ columnType: 'numeric', nullable: true })
	paid?: string;

	@Property({ columnType: 'numeric', nullable: true })
	odz?: string;

	@Property({ columnType: 'numeric', nullable: true })
	pdz?: string;

	@Property({ nullable: true })
	daysPastDue?: number;

	@Property({ columnType: 'numeric', nullable: true })
	gdz?: string;

	@Property({ columnType: 'int8', nullable: true })
	versionDoc?: string;

	@PrimaryKey({ columnType: 'int8' })
	id!: string;
}
