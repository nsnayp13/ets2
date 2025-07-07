import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { BonusPersonEntity } from './bonus-person.entity';

@Entity({ schema: 'public', tableName: 'bonus_promocode' })
export class BonusPromocodeEntity {
	[OptionalProps]?: 'dateCreate' | 'recieved';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property()
	price!: number;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;

	@Property({ length: 6, nullable: true })
	dateRecieve?: Date;

	@Property({ nullable: true })
	promocode?: string;

	@Property({ default: false })
	recieved = false;

	@ManyToOne({
		entity: () => BonusPersonEntity,
		fieldName: 'bonus_person_id',
	})
	bonusPerson!: BonusPersonEntity;
}
