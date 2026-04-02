import { Entity, ManyToOne, OneToMany, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';

import { PriceTypeEntity } from '../testEntity/price-type.entity';
import { MultiplicitySaleTemplateEntity } from '../testEntity/multiplicity-sale-template.entity';
import { DepartmentEntity } from '../department/department.entity';
import { DocumentOnecEntity } from '../entity/document-onec.entity';
import { PriceListUploadEntity } from '../entity/price-list-upload.entity';
import { ContractorEntity } from '../entity/contractor.entity';
import { PriceListRepository } from './price-list.repository';
import type { AutoLoadEmailSettings } from './pricelist.interface';

@Entity({ schema: 'prdt', tableName: 'price', repository: () => PriceListRepository })
export class PriceListEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 6, nullable: true, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate?: Date;

	// @Property({length: 6, nullable: true, defaultRaw: 'now()'})
	// dm?: Date;

	@Property({ length: 6, nullable: false, default: 'Nw', fieldName: 'status' })
	status!: string;

	// @ManyToOne({entity: () => Supplier, nullable: true})
	// supplier?: Supplier;

	// @ManyToOne({entity: () => Location, nullable: true})
	// location?: Location;

	@Property({ length: 3, nullable: false, default: 'RUB', fieldName: 'currency_id' })
	currencyId = 'RUB';

	// @Property({length: 6, nullable: true})
	// recalcDate?: Date;

	@Property({ columnType: 'int2', nullable: true })
	deliveryDays: number | null;

	@Property({ columnType: 'numeric', defaultRaw: '1', nullable: false })
	coef: number | null;

	@Property({ length: 150, nullable: false })
	name: string;

	// @Property({ fieldName: 'code_1c', length: 50, nullable: true })
	// code1c?: string;

	@Property({ length: 10, nullable: true, fieldName: 'price_code1c' })
	priceCode1c?: string;

	@Property({ columnType: 'int2', nullable: true, default: 999 })
	updateDays = 999;

	@Property({ nullable: true })
	trusted?: boolean;

	// @Property({nullable: true})
	// partnerId?: number;

	@ManyToOne({ entity: () => DepartmentEntity, nullable: false, fieldName: 'partner_id' })
	department!: DepartmentEntity;

	// @Property({length: 10, nullable: true})
	// priceCode1c?: string;

	@ManyToOne({ entity: () => PriceTypeEntity, fieldName: 'type', nullable: false })
	type: PriceTypeEntity;

	@Property({
		columnType: 'numeric',
		precision: 5,
		scale: 2,
		nullable: true,
		fieldName: 'currency_value',
	})
	currencyValue?: number | null;
	//
	// @Property({columnType: 'numeric', nullable: true})
	// coefAd?: string;
	//
	// @Property({nullable: true})
	// shipmentPerc?: number;
	//
	// @Property({nullable: true})
	// expirPerc?: number;
	//
	// @Property({nullable: true})
	// expirPeriod?: number;

	@Property({ columnType: 'int2', nullable: true, default: 100 })
	deliveryProb?: number = 100;

	@Property({ nullable: true, default: 5 })
	deliveryProbId?: number = 5;

	// @ManyToOne({entity: () => Company, nullable: true})
	// company?: Company;

	// @Property({default: false})
	// reserveOn: boolean = false;

	// @Property({default: false})
	// queryStock: boolean = false;

	@Property({ columnType: 'numeric', nullable: true })
	minSum?: string;

	// @Property({length: 8, nullable: true})
	// warehouseCode?: string;

	/* @deprecated */
	@ManyToOne({ entity: () => MultiplicitySaleTemplateEntity, defaultRaw: '1' })
	multiplicitySaleTemplate!: MultiplicitySaleTemplateEntity;

	@OneToOne(() => DocumentOnecEntity, { nullable: true, fieldName: 'base_document_id' })
	documentOnec?: DocumentOnecEntity | null;

	@Property({ columnType: 'text[]', nullable: true })
	autoLoadingFormulas?: string[];

	@Property({ columnType: 'varchar(255)', nullable: true })
	autoLoadingEmail?: string;

	@Property({ columnType: 'boolean', nullable: true, default: false })
	autoLoadingEnabled?: boolean;

	@Property({
		columnType: 'jsonb',
		nullable: true,
		fieldName: 'auto_load_email_settings',
		persist: false,
	})
	autoLoadEmailSettings?: AutoLoadEmailSettings | null;

	@Property({
		columnType: 'int2[]',
		nullable: true,
		fieldName: 'upload_mapping',
		persist: false,
	})
	uploadMapping?: number[];

	@OneToMany(() => PriceListUploadEntity, priceListUpload => priceListUpload.pricelist)
	priceListUploads?: PriceListUploadEntity[];

	@ManyToOne({ entity: () => ContractorEntity, nullable: true, fieldName: 'contractor_id' })
	contractor?: ContractorEntity | null;

	// @ManyToOne({
	//     entity: () => Warehouse, nullable:
	//       true
	//   }
	// )
	// warehouse ?: Warehouse;

	@Property({ columnType: 'uuid', nullable: true, fieldName: 'onec_id' })
	onecId: string | null;
}
