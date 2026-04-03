import { Field, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

@InputType({
	description: 'Фильтр постраничной выборки строк импорта (price_list_upload_product)',
})
export class PriceListUploadProductPageFilterInput {
	@Field(() => Int, {
		description:
			'ID записи загрузки (price_list_upload.id), тот же id, что в списке priceListUploads / журнале импорта',
	})
	@Type(() => Number)
	@IsInt()
	@Min(1)
	priceListUploadId!: number;

	@Field(() => Int, {
		nullable: true,
		description: 'Смещение (OFFSET), по умолчанию 0',
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(0)
	skip?: number;

	@Field(() => Int, {
		nullable: true,
		description: 'Размер страницы (LIMIT), по умолчанию 500, максимум 500',
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(500)
	take?: number;

	@Field(() => String, {
		nullable: true,
		description:
			'Точное совпадение с артикулом товара (product.oem), как в БД. Без подстроки и без ILIKE. Пусто — все строки загрузки.',
	})
	@IsOptional()
	@IsString()
	@MaxLength(50)
	productOem?: string;
}
