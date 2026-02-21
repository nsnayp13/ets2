import { ObjectType, Field } from '@nestjs/graphql';
import { UpdProductsType } from './upd-products.model';
import { UpdRecentRequestIdType } from './upd-recent-request-id.model';

@ObjectType()
export class UpdDocumentType {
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

	@Field(() => String)
	documentDate: string;

	@Field(() => String, { nullable: true })
	directorFullName?: string;

	@Field(() => String, { nullable: true })
	directorPosition?: string;

	@Field(() => UpdProductsType)
	products: UpdProductsType;

	@Field(() => [UpdRecentRequestIdType], { nullable: true })
	recentRequestIds?: UpdRecentRequestIdType[];
}
