import { ObjectType, Field, Int, registerEnumType } from '@nestjs/graphql';
import { PriceListUploadStatus } from '@ets/service';

registerEnumType(PriceListUploadStatus, {
	name: 'status',
	description: 'status',
});

@ObjectType()
export class PriceListUploadOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	originalRowNumber: number;

	@Field({ nullable: true })
	fromAddress?: string | null;

	@Field()
	filename: string;

	@Field({ nullable: true })
	filepath?: string | null;

	@Field({ nullable: true })
	errorMessage?: string | null;

	@Field(() => PriceListUploadStatus)
	status: PriceListUploadStatus;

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

	@Field(() => Int)
	userId: number;

	@Field(() => Int, { nullable: true })
	priceListId?: number | null;
}
