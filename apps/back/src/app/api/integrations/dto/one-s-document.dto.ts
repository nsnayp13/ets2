import { OneSDocumentType, OneSKaEventType } from '@ets/types';
import { IsString, IsNotEmpty, IsArray, ValidateNested, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO для документа из 1С с валидацией
 * Реализует контракт OneSDocumentType из @ets/types
 * TypeScript гарантирует, что структура DTO соответствует контракту
 */
export class OneSDocumentDto implements OneSDocumentType {
	/**
	 * Название сущности из 1С (например: "Номенклатура", "Контрагент", "Склад" и т.д.)
	 */
	@IsString()
	@IsNotEmpty()
	entityName: string;

	/**
	 * Ключи сущности из 1С
	 * Для документов и справочников: { key: "GUID" } - где key это GUID документа/справочника
	 * Для регистров: { "Номенклатура_Key": "GUID1", "СкладКомпании_Key": "GUID2", ... } - где названия ключей приходят из payload 1С, а значения - GUID
	 */
	@IsObject()
	@IsNotEmpty()
	entityKey: Record<string, string>;
}

/**
 * DTO для params с массивом документов
 */
class OneSDocumentsParamsDto {
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => OneSDocumentDto)
	items: OneSDocumentDto[];
}

/**
 * DTO для события 'ka' из 1С с валидацией
 * Реализует контракт OneSKaEventType из @ets/types
 * TypeScript гарантирует, что структура DTO соответствует контракту
 */
export class OneSKaEventDto implements OneSKaEventType {
	@IsObject()
	@ValidateNested()
	@Type(() => OneSDocumentsParamsDto)
	params: OneSDocumentsParamsDto;
}
