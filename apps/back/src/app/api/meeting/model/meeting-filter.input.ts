import { MeetingFilterType, MeetingID } from '@ets/service';
import { InputType, Field, Int, OmitType } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsArray, IsDate, IsString } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Meeting Filter Input
 *
 * @description GraphQL InputType для фильтрации Meeting.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует MeetingFilterType из lib/service.
 */
@InputType()
export class MeetingFilterInput implements MeetingFilterType {
	@Field(() => [Int], { nullable: true, description: 'Filter by Meeting IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: MeetingID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Client IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];

	@Field(() => [String], { nullable: true, description: 'Filter by Address IDs' })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	addressIds?: string[];

	@Field(() => [Int], { nullable: true, description: 'Filter by User IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	userIds?: number[];

	@Field({ nullable: true, description: 'Filter by date' })
	@IsOptional()
	@IsString()
	date?: string;

	@Field(() => [Date], { nullable: true, description: 'Filter by dateCreate period [from, to]' })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	period?: [Date, Date];

	@Field(() => [Int], { nullable: true, description: 'Filter by File IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	fileIds?: number[];
}

/**
 * Meeting Filter Input Client Context
 *
 * @description Контекстная версия фильтра для ResolveField клиента.
 * Исключает поле clientIds, так как клиент известен из @Parent().
 */
@InputType()
export class MeetingFilterInputClientCtx extends OmitType(MeetingFilterInput, [
	'clientIds',
] as const) {}
