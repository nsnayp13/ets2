import { Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { AccountEntity } from '../account/account.entity';
import { ItemEntity } from '../item/item.entity';
import { BasketRepository } from './basket.repository';

@Entity({ schema: 'ordr', tableName: 'basket', repository: () => BasketRepository })
export class BasketEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 150, nullable: true })
	title?: string;

	@Property({ length: 6, nullable: true })
	dc?: Date;

	@ManyToOne({
		entity: () => AccountEntity,
		nullable: false,
		fieldName: 'customer_id',
	})
	account?: AccountEntity;

	@Property({ columnType: 'int2', nullable: true, default: 1 })
	status?: number = 1;

	@Property({ nullable: true })
	active?: boolean;

	@Property({ columnType: 'int8', nullable: true })
	ownerId?: string;

	@Property({ nullable: true, default: true })
	visible?: boolean = true;

	@Property({ columnType: 'int8', nullable: true })
	numberListId?: string;

	@OneToMany(() => ItemEntity, (i: ItemEntity) => i.basket)
	items = new Collection<ItemEntity>(this);
}
