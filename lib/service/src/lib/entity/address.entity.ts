import { Entity, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ClientAddressEntity } from './client-address.entity';
import { AddressRepository } from './address.repository';

@Entity({ schema: 'cstmr', tableName: 'address_data', repository: () => AddressRepository })
export class AddressEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ nullable: true })
	area?: string;

	@Property({ nullable: true })
	areaFiasId?: string;

	@Property({ nullable: true })
	areaKladrId?: string;

	@Property({ nullable: true })
	areaType?: string;

	@Property({ nullable: true })
	areaTypeFull?: string;

	@Property({ nullable: true })
	areaWithType?: string;

	@Property({ nullable: true })
	beltwayDistance?: string;

	@Property({ nullable: true })
	beltwayHit?: string;

	@Property({ nullable: true })
	block?: string;

	@Property({ nullable: true })
	blockType?: string;

	@Property({ nullable: true })
	blockTypeFull?: string;

	@Property({ nullable: true })
	capitalMarker?: string;

	@Property({ nullable: true })
	city?: string;

	@Property({ nullable: true })
	cityArea?: string;

	@Property({ nullable: true })
	cityDistrict?: string;

	@Property({ nullable: true })
	cityDistrictFiasId?: string;

	@Property({ nullable: true })
	cityDistrictKladrId?: string;

	@Property({ nullable: true })
	cityDistrictType?: string;

	@Property({ nullable: true })
	cityDistrictTypeFull?: string;

	@Property({ nullable: true })
	cityDistrictWithType?: string;

	@Property({ nullable: true })
	cityFiasId?: string;

	@Property({ nullable: true })
	cityKladrId?: string;

	@Property({ nullable: true })
	cityType?: string;

	@Property({ nullable: true })
	cityTypeFull?: string;

	@Property({ nullable: true })
	cityWithType?: string;

	@Property({ nullable: true })
	country?: string;

	@Property({ nullable: true })
	fiasId?: string;

	@Property({ nullable: true })
	fiasLevel?: string;

	@Property({ nullable: true })
	flat?: string;

	@Property({ nullable: true })
	flatArea?: string;

	@Property({ nullable: true })
	flatPrice?: string;

	@Property({ nullable: true })
	flatType?: string;

	@Property({ nullable: true })
	flatTypeFull?: string;

	@Property({ nullable: true })
	geoLat?: string;

	@Property({ nullable: true })
	geoLon?: string;

	@Property({ nullable: true })
	historyValues?: string;

	@Property({ nullable: true })
	house?: string;

	@Property({ nullable: true })
	houseFiasId?: string;

	@Property({ nullable: true })
	houseKladrId?: string;

	@Property({ nullable: true })
	houseType?: string;

	@Property({ nullable: true })
	houseTypeFull?: string;

	@Property({ nullable: true })
	kladrId?: string;

	@Property({ nullable: true })
	metro?: string;

	@Property({ nullable: true })
	okato?: string;

	@Property({ nullable: true })
	oktmo?: string;

	@Property({ nullable: true })
	postalBox?: string;

	@Property({ nullable: true })
	postalCode?: string;

	@Property({ nullable: true })
	qcGeo?: string;

	@Property({ nullable: true })
	region?: string;

	@Property({ nullable: true })
	regionFiasId?: string;

	@Property({ nullable: true })
	regionKladrId?: string;

	@Property({ nullable: true })
	regionType?: string;

	@Property({ nullable: true })
	regionTypeFull?: string;

	@Property({ nullable: true })
	regionWithType?: string;

	@Property({ nullable: true })
	settlement?: string;

	@Property({ nullable: true })
	settlementFiasId?: string;

	@Property({ nullable: true })
	settlementKladrId?: string;

	@Property({ nullable: true })
	settlementType?: string;

	@Property({ nullable: true })
	settlementTypeFull?: string;

	@Property({ nullable: true })
	settlementWithType?: string;

	@Property({ nullable: true })
	source?: string;

	@Property({ nullable: true })
	squareMeterPrice?: string;

	@Property({ nullable: true })
	street?: string;

	@Property({ nullable: true })
	streetFiasId?: string;

	@Property({ nullable: true })
	streetKladrId?: string;

	@Property({ nullable: true })
	streetType?: string;

	@Property({ nullable: true })
	streetTypeFull?: string;

	@Property({ nullable: true })
	streetWithType?: string;

	@Property({ nullable: true })
	taxOffice?: string;

	@Property({ nullable: true })
	taxOfficeLegal?: string;

	@Property({ nullable: true })
	timezone?: string;

	// @ManyToOne({entity: () => AddressType, nullable: true})
	// addressType?: AddressType;

	// @ManyToOne({entity: () => ContractorEntity, nullable: true,})
	// contractor?: ContractorEntity;

	@Property({ nullable: true })
	addressString?: string;
	//
	// @ManyToOne({entity: () => CompanyEntity, nullable: true, index: 'address_data_idx'})
	// company?: CompanyEntity;

	@Property({ nullable: true })
	addressCustom?: string;

	@OneToOne({ entity: () => ClientAddressEntity, mappedBy: 'address' })
	clientAddress?: ClientAddressEntity;
}
