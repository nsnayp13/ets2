import { ObjectType, Field, Int } from '@nestjs/graphql';

/**
 * Только скаляры; `user`, `brand`, `files` — через `RefundBrandResponsibleOutputResolver` (как у продукта лояльности).
 */
@ObjectType()
export class RefundBrandResponsibleOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	userId: number;

	@Field(() => Int)
	brandId: number;

	/** Идентификаторы `public.file` (документы настроек возврата по бренду). */
	@Field(() => [Int])
	fileIds: number[];
}
