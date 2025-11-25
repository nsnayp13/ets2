import { ObjectType, Field } from '@nestjs/graphql';

/**
 * Address Output - GraphQL модель адреса
 *
 * @description Output модель для GraphQL API. Содержит только простые данные (ID и скалярные поля).
 * Все поля опциональны, так как адрес может быть не полностью заполнен.
 */
@ObjectType()
export class AddressOutput {
	@Field(() => String)
	id: string;

	@Field(() => String, { nullable: true })
	area?: string | null;

	@Field(() => String, { nullable: true })
	areaFiasId?: string | null;

	@Field(() => String, { nullable: true })
	areaKladrId?: string | null;

	@Field(() => String, { nullable: true })
	areaType?: string | null;

	@Field(() => String, { nullable: true })
	areaTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	areaWithType?: string | null;

	@Field(() => String, { nullable: true })
	beltwayDistance?: string | null;

	@Field(() => String, { nullable: true })
	beltwayHit?: string | null;

	@Field(() => String, { nullable: true })
	block?: string | null;

	@Field(() => String, { nullable: true })
	blockType?: string | null;

	@Field(() => String, { nullable: true })
	blockTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	capitalMarker?: string | null;

	@Field(() => String, { nullable: true })
	city?: string | null;

	@Field(() => String, { nullable: true })
	cityArea?: string | null;

	@Field(() => String, { nullable: true })
	cityDistrict?: string | null;

	@Field(() => String, { nullable: true })
	cityDistrictFiasId?: string | null;

	@Field(() => String, { nullable: true })
	cityDistrictKladrId?: string | null;

	@Field(() => String, { nullable: true })
	cityDistrictType?: string | null;

	@Field(() => String, { nullable: true })
	cityDistrictTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	cityDistrictWithType?: string | null;

	@Field(() => String, { nullable: true })
	cityFiasId?: string | null;

	@Field(() => String, { nullable: true })
	cityKladrId?: string | null;

	@Field(() => String, { nullable: true })
	cityType?: string | null;

	@Field(() => String, { nullable: true })
	cityTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	cityWithType?: string | null;

	@Field(() => String, { nullable: true })
	country?: string | null;

	@Field(() => String, { nullable: true })
	fiasId?: string | null;

	@Field(() => String, { nullable: true })
	fiasLevel?: string | null;

	@Field(() => String, { nullable: true })
	flat?: string | null;

	@Field(() => String, { nullable: true })
	flatArea?: string | null;

	@Field(() => String, { nullable: true })
	flatPrice?: string | null;

	@Field(() => String, { nullable: true })
	flatType?: string | null;

	@Field(() => String, { nullable: true })
	flatTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	geoLat?: string | null;

	@Field(() => String, { nullable: true })
	geoLon?: string | null;

	@Field(() => String, { nullable: true })
	historyValues?: string | null;

	@Field(() => String, { nullable: true })
	house?: string | null;

	@Field(() => String, { nullable: true })
	houseFiasId?: string | null;

	@Field(() => String, { nullable: true })
	houseKladrId?: string | null;

	@Field(() => String, { nullable: true })
	houseType?: string | null;

	@Field(() => String, { nullable: true })
	houseTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	kladrId?: string | null;

	@Field(() => String, { nullable: true })
	metro?: string | null;

	@Field(() => String, { nullable: true })
	okato?: string | null;

	@Field(() => String, { nullable: true })
	oktmo?: string | null;

	@Field(() => String, { nullable: true })
	postalBox?: string | null;

	@Field(() => String, { nullable: true })
	postalCode?: string | null;

	@Field(() => String, { nullable: true })
	qcGeo?: string | null;

	@Field(() => String, { nullable: true })
	region?: string | null;

	@Field(() => String, { nullable: true })
	regionFiasId?: string | null;

	@Field(() => String, { nullable: true })
	regionKladrId?: string | null;

	@Field(() => String, { nullable: true })
	regionType?: string | null;

	@Field(() => String, { nullable: true })
	regionTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	regionWithType?: string | null;

	@Field(() => String, { nullable: true })
	settlement?: string | null;

	@Field(() => String, { nullable: true })
	settlementFiasId?: string | null;

	@Field(() => String, { nullable: true })
	settlementKladrId?: string | null;

	@Field(() => String, { nullable: true })
	settlementType?: string | null;

	@Field(() => String, { nullable: true })
	settlementTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	settlementWithType?: string | null;

	@Field(() => String, { nullable: true })
	source?: string | null;

	@Field(() => String, { nullable: true })
	squareMeterPrice?: string | null;

	@Field(() => String, { nullable: true })
	street?: string | null;

	@Field(() => String, { nullable: true })
	streetFiasId?: string | null;

	@Field(() => String, { nullable: true })
	streetKladrId?: string | null;

	@Field(() => String, { nullable: true })
	streetType?: string | null;

	@Field(() => String, { nullable: true })
	streetTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	streetWithType?: string | null;

	@Field(() => String, { nullable: true })
	taxOffice?: string | null;

	@Field(() => String, { nullable: true })
	taxOfficeLegal?: string | null;

	@Field(() => String, { nullable: true })
	timezone?: string | null;

	@Field(() => String, { nullable: true })
	addressString?: string | null;

	@Field(() => String, { nullable: true })
	addressCustom?: string | null;
}
