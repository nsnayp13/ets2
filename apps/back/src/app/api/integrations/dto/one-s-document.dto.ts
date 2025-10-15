import { OneSDocumentType, OneSKaEventType } from '@ets/types';
import {
	IsString,
	IsNotEmpty,
	IsArray,
	ValidateNested,
	IsObject,
	ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO для документа из 1С с валидацией
 * Реализует контракт OneSDocumentType из @ets/types
 * TypeScript гарантирует, что структура DTO соответствует контракту
 */
export class OneSDocumentDto implements OneSDocumentType {
	/**
	 * Тип документа из 1С (например: "Номенклатура", "Контрагент", "Склад" и т.д.)
	 */
	@IsString()
	@IsNotEmpty()
	documentName: string;

	/**
	 * GUID документа из 1С
	 */
	@IsString()
	@IsNotEmpty()
	GUID: string;
}

/**
 * DTO для params с массивом документов
 */
class OneSDocumentsParamsDto {
	@IsArray()
	@ArrayMinSize(1, { message: 'items array must contain at least one element' })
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
