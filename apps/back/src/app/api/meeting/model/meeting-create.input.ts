import { MeetingCreateType } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsString, IsNumber, IsOptional, IsArray, IsDate, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Meeting Create Input - GraphQL InputType для создания встречи
 *
 * @description Input модель для мутации создания встречи.
 * Имплементирует MeetingCreateType из lib/service для type-safety.
 */
@InputType()
export class MeetingCreateInput implements MeetingCreateType {
	@Field(() => Int)
	@IsInt()
	clientId!: number;

	@Field()
	@IsString()
	addressId!: string;

	@Field(() => Int)
	@IsInt()
	userId!: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	text1?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	text2?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	text3?: string | null;

	@Field()
	@IsString()
	date!: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	description?: string | null;

	@Field(() => Date)
	@IsDate()
	@Type(() => Date)
	dateCreate!: Date;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	potential?: number | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	wirksam?: number | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	aggregateId?: number | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	aggregate?: number | null;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	fileIds?: number[] | null;
}
