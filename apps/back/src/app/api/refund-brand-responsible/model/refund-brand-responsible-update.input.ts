import { InputType, Field, Int } from '@nestjs/graphql';
import { IsArray, IsInt, IsOptional } from 'class-validator';

@InputType()
export class RefundBrandResponsibleUpdateInput {
	@Field(() => Int)
	@IsInt()
	id: number;

	@Field(() => Int)
	@IsInt()
	userId: number;

	@Field(() => Int)
	@IsInt()
	brandId: number;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	fileIds?: number[] | null;
}
