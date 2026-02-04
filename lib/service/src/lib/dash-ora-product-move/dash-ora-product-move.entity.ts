import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { DashOraProductMoveStatusEntity } from './dash-ora-product-move-status.entity';
import type { DashOraProductMoveInfo } from './dash-ora-product-move-info.type';

@Entity({ schema: 'public', tableName: 'dash_ora_product_move' })
export class DashOraProductMoveEntity {
	@PrimaryKey({ columnType: 'bigint', fieldName: 'document_id' })
	documentId!: number;

	@ManyToOne({
		entity: () => DashOraProductMoveStatusEntity,
		fieldName: 'status_id',
	})
	status!: DashOraProductMoveStatusEntity;

	@Property({
		columnType: 'jsonb',
		nullable: true,
		type: 'json',
	})
	info?: DashOraProductMoveInfo | null;

	@Property({
		columnType: 'jsonb',
		nullable: true,
	})
	bitrix?: { dealId: string; statusId?: number } | null;

	@Property({
		columnType: 'timestamp',
		fieldName: 'dm',
		defaultRaw: 'now()',
	})
	dm!: Date;
}
