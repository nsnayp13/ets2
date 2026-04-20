import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { DashOraProductMoveStatusEntity } from './dash-ora-product-move-status.entity';
import type { DashOraProductMoveInfo } from './dash-ora-product-move-info.type';
import { DashOraProductMoveRepository } from './dash-ora-product-move.repository';

@Entity({
	schema: 'public',
	tableName: 'dash_ora_product_move',
	repository: () => DashOraProductMoveRepository,
})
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
	/** Данные синхронизации с Bitrix: dealId и dm (date_modification) — выборка по (bitrix IS NULL OR bitrix.dm < entity.dm) */
	bitrix?: {
		dealId: string;
		/** Дата изменения записи (UTC ISO), для сравнения с entity.dm */
		dm?: string;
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

	/** Срок завершения (CLOSEDATE в Bitrix), timestamp with time zone */
	@Property({
		columnType: 'timestamp',
		fieldName: 'deadline',
		nullable: false,
	})
	deadline: Date ;

	/** Просрочка в днях (UF_CRM_1772706649070 в Bitrix) */
	@Property({
		columnType: 'integer',
		fieldName: 'days_overdue',
		nullable: false,
		default: 0,
	})
	days_overdue!: number;

	/** Описание */
	@Property({
		columnType: 'text',
		fieldName: 'description',
		nullable: true,
	})
	description?: string | null;

	/** Плановая дата завершения перемещения  UF_CRM_1773139902857*/
	@Property({
		columnType: 'timestamp',
		fieldName: 'date_plan_deal_end',
		nullable: true,
	})
	date_plan_deal_end?: Date | null;

	/** Скорректированная дата завершения перемещения  UF_CRM_1773139933680*/
	@Property({
		columnType: 'timestamp',
		fieldName: 'date_fact_deal_end',
		nullable: true,
	})
	date_fact_deal_end?: Date | null;

	/** Отклонение на этапе "Заявка на перемещение" UF_CRM_1773139957912*/
	@Property({
		columnType: 'integer',
		fieldName: 'deviant_days_request',
		nullable: true,
	})
	deviant_days_request?: number | null;

	/** Отклонение на этапе "Сборка на складе-отправителя" UF_CRM_1773139975984*/
	@Property({
		columnType: 'integer',
		fieldName: 'deviant_days_picking_source',
		nullable: true,
	})
	deviant_days_picking_source?: number | null;

	/** Отклонение на этапе "Транспортировка" UF_CRM_1773140045481*/
	@Property({
		columnType: 'integer',
		fieldName: 'deviant_days_transit',
		nullable: true,
	})
	deviant_days_transit?: number | null;

	/** Отклонение на этапе "Приемка на складе-получателя" UF_CRM_1773140065696*/
	@Property({
		columnType: 'integer',
		fieldName: 'deviant_days_acceptance_target',
		nullable: true,
	})
	deviant_days_acceptance_target?: number | null;

	/** Отклонение на этапе "Отправка в ТК" UF_CRM_1773140107385*/
	@Property({
		columnType: 'integer',
		fieldName: 'deviant_days_sending_to_tk',
		nullable: true,
	})
	deviant_days_sending_to_tk?: number | null;

	/** Отклонение на этапе "Получен на склад (от ТК)" UF_CRM_1773140126648*/
	@Property({
		columnType: 'integer',
		fieldName: 'deviant_days_received_at_warehouse',
		nullable: true,
	})
	deviant_days_received_at_warehouse?: number | null;

	/** Отклонение от плановой даты завершения (UF_CRM_1773140856017 в Bitrix) */
	@Property({
		columnType: 'integer',
		fieldName: 'deviant_days',
		nullable: true,
	})
	deviant_days?: number | null;
}
