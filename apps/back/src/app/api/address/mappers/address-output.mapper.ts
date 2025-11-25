import { Injectable } from '@nestjs/common';
import { AddressEntity } from '@ets/service';
import { AddressOutput } from '../model/address.output';

/**
 * Address Output Mapper - Маппер для преобразования Entity в Output
 *
 * @description Маппер для преобразования AddressEntity (из lib/service) в AddressOutput (GraphQL модель).
 * Принимает Entity с полными данными, возвращает Output модель только с простыми данными.
 */
@Injectable()
export class AddressOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @description Преобразует AddressEntity в AddressOutput, извлекая все поля.
	 *
	 * @param entity - AddressEntity с полными данными из lib/service
	 * @returns AddressOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: AddressEntity): AddressOutput {
		const output = new AddressOutput();

		output.id = entity.id;
		output.area = entity.area ?? null;
		output.areaFiasId = entity.areaFiasId ?? null;
		output.areaKladrId = entity.areaKladrId ?? null;
		output.areaType = entity.areaType ?? null;
		output.areaTypeFull = entity.areaTypeFull ?? null;
		output.areaWithType = entity.areaWithType ?? null;
		output.beltwayDistance = entity.beltwayDistance ?? null;
		output.beltwayHit = entity.beltwayHit ?? null;
		output.block = entity.block ?? null;
		output.blockType = entity.blockType ?? null;
		output.blockTypeFull = entity.blockTypeFull ?? null;
		output.capitalMarker = entity.capitalMarker ?? null;
		output.city = entity.city ?? null;
		output.cityArea = entity.cityArea ?? null;
		output.cityDistrict = entity.cityDistrict ?? null;
		output.cityDistrictFiasId = entity.cityDistrictFiasId ?? null;
		output.cityDistrictKladrId = entity.cityDistrictKladrId ?? null;
		output.cityDistrictType = entity.cityDistrictType ?? null;
		output.cityDistrictTypeFull = entity.cityDistrictTypeFull ?? null;
		output.cityDistrictWithType = entity.cityDistrictWithType ?? null;
		output.cityFiasId = entity.cityFiasId ?? null;
		output.cityKladrId = entity.cityKladrId ?? null;
		output.cityType = entity.cityType ?? null;
		output.cityTypeFull = entity.cityTypeFull ?? null;
		output.cityWithType = entity.cityWithType ?? null;
		output.country = entity.country ?? null;
		output.fiasId = entity.fiasId ?? null;
		output.fiasLevel = entity.fiasLevel ?? null;
		output.flat = entity.flat ?? null;
		output.flatArea = entity.flatArea ?? null;
		output.flatPrice = entity.flatPrice ?? null;
		output.flatType = entity.flatType ?? null;
		output.flatTypeFull = entity.flatTypeFull ?? null;
		output.geoLat = entity.geoLat ?? null;
		output.geoLon = entity.geoLon ?? null;
		output.historyValues = entity.historyValues ?? null;
		output.house = entity.house ?? null;
		output.houseFiasId = entity.houseFiasId ?? null;
		output.houseKladrId = entity.houseKladrId ?? null;
		output.houseType = entity.houseType ?? null;
		output.houseTypeFull = entity.houseTypeFull ?? null;
		output.kladrId = entity.kladrId ?? null;
		output.metro = entity.metro ?? null;
		output.okato = entity.okato ?? null;
		output.oktmo = entity.oktmo ?? null;
		output.postalBox = entity.postalBox ?? null;
		output.postalCode = entity.postalCode ?? null;
		output.qcGeo = entity.qcGeo ?? null;
		output.region = entity.region ?? null;
		output.regionFiasId = entity.regionFiasId ?? null;
		output.regionKladrId = entity.regionKladrId ?? null;
		output.regionType = entity.regionType ?? null;
		output.regionTypeFull = entity.regionTypeFull ?? null;
		output.regionWithType = entity.regionWithType ?? null;
		output.settlement = entity.settlement ?? null;
		output.settlementFiasId = entity.settlementFiasId ?? null;
		output.settlementKladrId = entity.settlementKladrId ?? null;
		output.settlementType = entity.settlementType ?? null;
		output.settlementTypeFull = entity.settlementTypeFull ?? null;
		output.settlementWithType = entity.settlementWithType ?? null;
		output.source = entity.source ?? null;
		output.squareMeterPrice = entity.squareMeterPrice ?? null;
		output.street = entity.street ?? null;
		output.streetFiasId = entity.streetFiasId ?? null;
		output.streetKladrId = entity.streetKladrId ?? null;
		output.streetType = entity.streetType ?? null;
		output.streetTypeFull = entity.streetTypeFull ?? null;
		output.streetWithType = entity.streetWithType ?? null;
		output.taxOffice = entity.taxOffice ?? null;
		output.taxOfficeLegal = entity.taxOfficeLegal ?? null;
		output.timezone = entity.timezone ?? null;
		output.addressString = entity.addressString ?? null;
		output.addressCustom = entity.addressCustom ?? null;

		return output;
	}
}
