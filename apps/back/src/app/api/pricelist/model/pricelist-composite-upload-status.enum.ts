import { registerEnumType } from '@nestjs/graphql';

/**
 * Сводный статус прайса для автозагрузки.
 * Строковые значения префиксованы так, чтобы лексикографическая сортировка совпадала с:
 * Ошибка → просрочен → загружается → успешно → (интервал/выкл. и пр.).
 */
export enum PricelistCompositeUploadStatus {
	UploadFailed = 'A1_UPLOAD_FAILED',
	Overdue = 'A2_OVERDUE',
	UploadProcessing = 'A3_UPLOAD_PROCESSING',
	UploadOk = 'A4_UPLOAD_OK',
	NoUpdateInterval = 'B0_NO_UPDATE_INTERVAL',
	PricelistDisabled = 'Z1_PRICELIST_DISABLED',
}

registerEnumType(PricelistCompositeUploadStatus, {
	name: 'PricelistCompositeUploadStatus',
	description: 'Сводный статус загрузки прайслиста',
});
