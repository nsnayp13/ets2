import { Entity, PrimaryKey } from '@mikro-orm/core';
import { ItemStatusRepository } from './item-status.repository';

@Entity({ tableName: '_d_item_status', schema: 'ordr', repository: () => ItemStatusRepository })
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
