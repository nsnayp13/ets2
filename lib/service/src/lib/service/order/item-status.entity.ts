import { Entity, PrimaryKey } from '@mikro-orm/core';

@Entity({ tableName: '_d_item_status', schema: 'ordr' })
export class ItemStatusEntity {
	@PrimaryKey({ columnType: 'bpchar', length: 2 })
	code!: string;

	// @Property({ length: 250, nullable: true })
	// name?: string;
	//
	// @Property({ nullable: true })
	// nextStatus?: string[];
	//
	// @Property({ fieldName: 's1C', columnType: 'int2', nullable: true })
	// s1C?: number;
}
