import { MeetingUpdateType, MeetingID } from '@ets/service';
import { InputType, Field, Int, ID } from '@nestjs/graphql';
import { IsString, IsNumber, IsOptional, IsArray, IsDate, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Meeting Update Input - GraphQL InputType для обновления встречи
 *
 * @description Input модель для мутации обновления встречи.
 * Имплементирует MeetingUpdateType из lib/service для type-safety.
 * Все поля опциональны, кроме id.
 */
@InputType()
export class MeetingUpdateInput implements MeetingUpdateType {
	@Field(() => ID)
	@IsInt()
	@Type(() => Number)
	id!: MeetingID;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	clientId?: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	addressId?: string;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	userId?: number;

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

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	date?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	description?: string | null;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateCreate?: Date;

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
