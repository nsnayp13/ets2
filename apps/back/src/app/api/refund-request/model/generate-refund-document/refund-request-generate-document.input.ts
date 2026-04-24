import { InputType, Field, GraphQLISODateTime, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { RefundRequestContractorInput } from './refund-request-contractor.input';
import { RefundRequestContactInput } from './refund-request-contact.input';
import { RefundRequestDocumentInput } from './refund-request-document.input';
import { RefundRequestProductInput } from './refund-request-product.input';
import { RefundRequestQualitySubtype } from '../refund-request-quality-subtype.enum';
import type { RefundRequestQualitySubtypeType } from '@ets/service';

@InputType()
export class RefundRequestGenerateDocumentInput {
	@Field(() => RefundRequestContractorInput)
	@Type(() => RefundRequestContractorInput)
	contractor: RefundRequestContractorInput;

	@Field(() => RefundRequestContactInput)
	@Type(() => RefundRequestContactInput)
	contact: RefundRequestContactInput;

	@Field(() => RefundRequestDocumentInput)
	@Type(() => RefundRequestDocumentInput)
	document: RefundRequestDocumentInput;

	@Field(() => Int)
	reasonId: number;

	@Field(() => RefundRequestQualitySubtype, { nullable: true })
	qualitySubtype?: RefundRequestQualitySubtypeType | null;

	@Field(() => Int, {
		nullable: true,
		description: 'Идентификатор бренда (`prdt.brand.id`), обязателен для причины «Качество».',
	})
	brandId?: number | null;

	@Field(() => [RefundRequestProductInput])
	@Type(() => RefundRequestProductInput)
	products: RefundRequestProductInput[];

	@Field(() => GraphQLISODateTime, {
		nullable: true,
		description:
			'Дата в шапке исходящего письма («… от «N» месяца YYYY г.»). Если не задана — дата генерации файла; при генерации по сохранённой заявке подставляется дата создания заявки.',
	})
	letterDate?: Date | null;
}
