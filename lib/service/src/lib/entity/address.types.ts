/**
 * Address Types - Типы для работы с адресами
 *
 * @description Типы без GraphQL декораторов для использования в Service и Repository
 */

/**
 * Базовый тип для полей адреса
 * Используется для композиции в Create и Update типах
 */
export type AddressFieldsType = {
	area?: string | null;
	areaFiasId?: string | null;
	areaKladrId?: string | null;
	areaType?: string | null;
	areaTypeFull?: string | null;
	areaWithType?: string | null;
	beltwayDistance?: string | null;
	beltwayHit?: string | null;
	block?: string | null;
	blockType?: string | null;
	blockTypeFull?: string | null;
	capitalMarker?: string | null;
	city?: string | null;
	cityArea?: string | null;
	cityDistrict?: string | null;
	cityDistrictFiasId?: string | null;
	cityDistrictKladrId?: string | null;
	cityDistrictType?: string | null;
	cityDistrictTypeFull?: string | null;
	cityDistrictWithType?: string | null;
	cityFiasId?: string | null;
	cityKladrId?: string | null;
	cityType?: string | null;
	cityTypeFull?: string | null;
	cityWithType?: string | null;
	country?: string | null;
	fiasId?: string | null;
	fiasLevel?: string | null;
	flat?: string | null;
	flatArea?: string | null;
	flatPrice?: string | null;
	flatType?: string | null;
	flatTypeFull?: string | null;
	geoLat?: string | null;
	geoLon?: string | null;
	historyValues?: string | null;
	house?: string | null;
	houseFiasId?: string | null;
	houseKladrId?: string | null;
	houseType?: string | null;
	houseTypeFull?: string | null;
	kladrId?: string | null;
	metro?: string | null;
	okato?: string | null;
	oktmo?: string | null;
	postalBox?: string | null;
	postalCode?: string | null;
	qcGeo?: string | null;
	region?: string | null;
	regionFiasId?: string | null;
	regionKladrId?: string | null;
	regionType?: string | null;
	regionTypeFull?: string | null;
	regionWithType?: string | null;
	settlement?: string | null;
	settlementFiasId?: string | null;
	settlementKladrId?: string | null;
	settlementType?: string | null;
	settlementTypeFull?: string | null;
	settlementWithType?: string | null;
	source?: string | null;
	squareMeterPrice?: string | null;
	street?: string | null;
	streetFiasId?: string | null;
	streetKladrId?: string | null;
	streetType?: string | null;
	streetTypeFull?: string | null;
	streetWithType?: string | null;
	taxOffice?: string | null;
	taxOfficeLegal?: string | null;
	timezone?: string | null;
	addressString?: string | null;
	addressCustom?: string | null;
};

/**
 * Тип для создания адреса - все поля опциональны, кроме clientId
 */
export type AddressCreateType = AddressFieldsType & {
	clientId: number;
};

/**
 * Тип для обновления адреса - наследует все поля + обязательный id
 */
export type AddressUpdateType = AddressFieldsType & {
	id: string;
};
