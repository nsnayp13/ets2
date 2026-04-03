import { Field, Int, ObjectType } from '@nestjs/graphql';
import { PriceListUploadProductOutput } from './price-list-upload-product.output';

@ObjectType({
	description: 'Страница строк импорта прайса с общим количеством (серверная пагинация)',
})
export class PriceListUploadProductPageOutput {
	@Field(() => [PriceListUploadProductOutput])
	items!: PriceListUploadProductOutput[];

	@Field(() => Int)
	totalCount!: number;
}
