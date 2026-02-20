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
	/** Данные синхронизации с Bitrix: dealId, последние отправленные statusId, deadline, mark_del */
	bitrix?: {
		dealId: string;
		statusId?: number;
		/** Дата в формате YYYY-MM-DD для сравнения при выборке */
		deadline?: string | null;
		mark_del?: boolean;
	} | null;

	@Property({
		columnType: 'timestamp',
		fieldName: 'dm',
		defaultRaw: 'now()',
	})
	dm!: Date;

	/** Пометка на удаление (UF_CRM_1771571794471 в Bitrix) */
	@Property({
		columnType: 'boolean',
		fieldName: 'mark_del',
		nullable: false,
		default: false,
	})
	mark_del!: boolean;

	/** Срок завершения (CLOSEDATE в Bitrix), timestamp without time zone */
	@Property({
		columnType: 'timestamp',
		fieldName: 'deadline',
		nullable: true,
	})
	deadline?: Date | null;
}
