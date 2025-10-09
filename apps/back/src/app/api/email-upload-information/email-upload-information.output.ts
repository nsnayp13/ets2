import { ObjectType, Field, Int } from '@nestjs/graphql';
import { PriceListModel } from '../pricelist/model/price-list.model';
import { UserOutput } from '../users/model/user.output';

@ObjectType()
export class EmailUploadInformationOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	originalRowNumber: number;

	@Field({ nullable: true })
	fromAddress?: string | null;

	@Field()
	filename: string;

	@Field()
	status: string;

	@Field({ nullable: true })
	jobId?: string | null;

	@Field(() => Int, { nullable: true })
	validRows?: number | null;

	@Field(() => Int, { nullable: true })
	chatgptAttempts?: number | null;

	@Field()
	dateCreate: Date;

	@Field()
	dateUpdate: Date;

	@Field(() => Int, { nullable: true })
	priceListId?: number | null;

	@Field(() => Int, { nullable: true })
	userId?: number | null;

	@Field(() => PriceListModel, { nullable: true })
	priceList?: PriceListModel | null;

	@Field(() => UserOutput, { nullable: true })
	user?: UserOutput | null;
}
