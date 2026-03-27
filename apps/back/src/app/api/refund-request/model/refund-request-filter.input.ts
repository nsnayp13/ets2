import { Field, InputType, Int } from '@nestjs/graphql';
import { RefundRequestFilterType, RefundRequestId } from '@ets/service';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsDate, IsNumber, IsOptional, IsString } from 'class-validator';
import { RefundRequestIdScalar } from '../refund-request-id.scalar';

@InputType()
export class RefundRequestFilterInput implements RefundRequestFilterType {
	@Field(() => [RefundRequestIdScalar], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: RefundRequestId[];

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	uuid?: string;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	isMy?: boolean;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	customerIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	contractorIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	statusIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	reasonIds?: number[];

	@Field(() => [Date], { nullable: true })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	dateCreate?: [Date, Date];

	@Field(() => [Date], { nullable: true })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	documentDate?: [Date, Date];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	excludeStatusIds?: number[];
}
