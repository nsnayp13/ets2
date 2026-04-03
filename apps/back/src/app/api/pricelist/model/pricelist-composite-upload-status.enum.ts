import { registerEnumType } from '@nestjs/graphql';

/**
 * Сводный статус прайса для автозагрузки.
 * Префиксы A/B/C — порядок сортировки; Z — «прайс выключен» всегда последний.
 */
export enum PricelistCompositeUploadStatus {
	UploadFailed = 'A1_UPLOAD_FAILED',
	Overdue = 'A2_OVERDUE',
	NoUpdateInterval = 'B0_NO_UPDATE_INTERVAL',
	UploadOk = 'C0_UPLOAD_OK',
	UploadProcessing = 'C1_UPLOAD_PROCESSING',
	PricelistDisabled = 'Z1_PRICELIST_DISABLED',
}

registerEnumType(PricelistCompositeUploadStatus, {
	name: 'PricelistCompositeUploadStatus',
	description: 'Сводный статус загрузки прайслиста',
});
