import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

/**
 * Тип контрагента (cstmr.requisite_type).
 * На старом сайте (siteapi) RequisiteType::getTitle() используется как ТипКлиента в SOAP 1С.
 * Ожидаемые значения 1С: "Юридическое лицо", "Частный предприниматель", "Частное лицо".
 */
@Entity({ schema: 'cstmr', tableName: 'requisite_type' })
export class ContractorTypeEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255, nullable: true })
	title?: string | null;
}
