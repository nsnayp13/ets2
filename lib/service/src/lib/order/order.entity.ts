import { Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { AccountEntity } from '../account/account.entity';
import { ItemEntity } from '../item/item.entity';
import { OrderRepository } from './order.repository';

@Entity({ schema: 'ordr', tableName: 'order', repository: () => OrderRepository })
export class OrderEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	// @ManyToOne({entity: () => DOrderStatus, nullable: true})
	// status?: DOrderStatus;

	@Property({ length: 6, nullable: true, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate?: Date;

	// @Index({name: 'order_idx'})
	// @Property({length: 6, nullable: true, defaultRaw: 'now()'})
	// dm?: Date;

	// @Property({length: 6, nullable: true})
	// dt?: Date;

	@ManyToOne({ entity: () => AccountEntity, nullable: false, fieldName: 'customer_id' })
	account: AccountEntity;

	// @ManyToOne({entity: () => Address, nullable: true})
	// address?: Address;

	@Property({ columnType: 'text', nullable: true })
	comment?: string;

	// @ManyToOne({entity: () => Branch, defaultRaw: '1'})
	// branch!: Branch;

	// @Property({columnType: 'int8', nullable: true})
	// parentId?: string;
	//
	// @Property({columnType: 'int8', nullable: true})
	// companyId?: string;
	//
	// @Property({fieldName: 'created_in_1c', default: false})
	// createdIn1c: boolean = false;

	@OneToMany(() => ItemEntity, (i: ItemEntity) => i.order)
	items = new Collection<ItemEntity>(this);

	@Property({ columnType: 'uuid', nullable: false, fieldName: 'idref_1c' })
	uuid!: string;
}
