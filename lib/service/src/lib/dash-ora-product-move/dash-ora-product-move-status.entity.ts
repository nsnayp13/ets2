import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'dash_ora_product_move_status' })
export class DashOraProductMoveStatusEntity {
	@PrimaryKey({ columnType: 'int2' })
	id!: number;

	@Property({ columnType: 'varchar' })
	name!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string | null;
}
