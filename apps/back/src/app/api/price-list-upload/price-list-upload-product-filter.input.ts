import { Field, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

/**
 * Фильтр строк импорта прайса (как паттерн ClientFilterInput: Field + class-validator + class-transformer).
 */
@InputType()
export class PriceListUploadProductFilterInput {
	@Field(() => Int, {
		description:
			'ID записи загрузки (price_list_upload.id), тот же id, что в списке priceListUploads / журнале импорта',
	})
	@Type(() => Number)
	@IsInt()
	@Min(1)
	priceListUploadId!: number;
}
