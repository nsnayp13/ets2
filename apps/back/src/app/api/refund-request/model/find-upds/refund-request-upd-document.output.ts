import { ObjectType, Field } from '@nestjs/graphql';
import { BigIntScalar } from '../../../../scalars/bigint.scalar';
import { RefundRequestUpdProductsOutput } from './refund-request-upd-products.output';
import { RefundRequestUpdRecentRequestIdOutput } from './refund-request-upd-recent-request-id.output';

@ObjectType()
export class RefundRequestUpdDocumentOutput {
	@Field(() => String, { nullable: true })
	organization?: string;

	@Field(() => String, { nullable: true })
	operationType?: string;

	@Field(() => String, { nullable: true })
	baseDocument?: string;

	@Field(() => String)
	contractorCode: string;

	@Field(() => String)
	contractorName: string;

	@Field(() => String, { nullable: true })
	sourceDocumentNumber?: string;

	@Field(() => String, { nullable: true })
	sourceDocumentDate?: string;

	@Field(() => Boolean, { nullable: true })
	hasBase?: boolean;

	@Field(() => String)
	documentNumber: string;

	/** GUID документа реализации в 1С (Ref_Key); нужен для загрузки строк через OData. */
	@Field(() => String, { nullable: true })
	onecId?: string | null;

	/** id строки `ordr.realization` в БД ETS. */
	@Field(() => BigIntScalar, { nullable: true })
	realizationId?: number | null;

	@Field(() => String)
	documentDate: string;

	@Field(() => String, { nullable: true })
	directorFullName?: string;

	@Field(() => String, { nullable: true })
	directorPosition?: string;

	@Field(() => RefundRequestUpdProductsOutput)
	products: RefundRequestUpdProductsOutput;

	@Field(() => [RefundRequestUpdRecentRequestIdOutput], { nullable: true })
	recentRequestIds?: RefundRequestUpdRecentRequestIdOutput[];
}
