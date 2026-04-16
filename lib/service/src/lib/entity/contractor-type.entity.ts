import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

/**
 * Тип контрагента (cstmr.requisite_type).
 * На старом сайте (siteapi) RequisiteType::getTitle() используется как ТипКлиента в SOAP 1С.
 * Ожидаемые значения 1С: "Юридическое лицо" (id 1), "Частный предприниматель" (id 2), "Частное лицо" (id 3).
 */
@Entity({ schema: 'cstmr', tableName: 'requisite_type' })
export class ContractorTypeEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255, nullable: true })
	title?: string | null;
}
