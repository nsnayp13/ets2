import { Field, InputType } from '@nestjs/graphql';
import { AddressCreateType } from '@ets/service';
import { IsString, IsOptional, IsNumber } from 'class-validator';

/**
 * Address Create Input - GraphQL InputType для создания адреса
 *
 * @description Input модель для мутации создания адреса.
 * Имплементирует AddressCreateType из lib/service для type-safety.
 * Все поля опциональны.
 */
@InputType()
export class AddressCreateInput implements AddressCreateType {
	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	area?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	areaFiasId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	areaKladrId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	areaType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	areaTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	areaWithType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	beltwayDistance?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	beltwayHit?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	block?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	blockType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	blockTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	capitalMarker?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	city?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityArea?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityDistrict?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityDistrictFiasId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityDistrictKladrId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityDistrictType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityDistrictTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityDistrictWithType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityFiasId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityKladrId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	cityWithType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	country?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	fiasId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	fiasLevel?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	flat?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	flatArea?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	flatPrice?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	flatType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	flatTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	geoLat?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	geoLon?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	historyValues?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	house?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	houseFiasId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	houseKladrId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	houseType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	houseTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	kladrId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	metro?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	okato?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	oktmo?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	postalBox?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	postalCode?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	qcGeo?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	region?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	regionFiasId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	regionKladrId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	regionType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	regionTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	regionWithType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	settlement?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	settlementFiasId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	settlementKladrId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	settlementType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	settlementTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	settlementWithType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	source?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	squareMeterPrice?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	street?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	streetFiasId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	streetKladrId?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	streetType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	streetTypeFull?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	streetWithType?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	taxOffice?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	taxOfficeLegal?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	timezone?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	addressString?: string | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	addressCustom?: string | null;

	@Field(() => Number)
	@IsNumber()
	clientId!: number;
}
