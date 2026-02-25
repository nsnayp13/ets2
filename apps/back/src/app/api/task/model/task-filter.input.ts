import { TaskFilterType, TaskID } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsArray, IsDate, IsString, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Task Filter Input
 *
 * @description GraphQL InputType для фильтрации Task.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует TaskFilterType из lib/service.
 */
@InputType()
export class TaskFilterInput implements TaskFilterType {
	@Field(() => [String], { nullable: true, description: 'Filter by Task IDs' })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	ids?: TaskID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by User IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	userIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Owner IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ownerIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Entity Type IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	entityTypeIds?: number[];

	@Field(() => [String], { nullable: true, description: 'Filter by Entity IDs' })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	entityIds?: string[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Type IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	typeIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Priority IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	priorityIds?: number[];

	@Field(() => Date, { nullable: true, description: 'Filter by dateStart' })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateStart?: Date;

	@Field(() => Date, { nullable: true, description: 'Filter by dateDeadline' })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateDeadline?: Date;

	@Field(() => Date, { nullable: true, description: 'Filter by dateClose' })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateClose?: Date;

	@Field(() => Boolean, {
		nullable: true,
		description: 'true = только закрытые (dateClose не null), false = только открытые. Не передано = все.',
	})
	@IsOptional()
	@IsBoolean()
	closed?: boolean;

	@Field(() => Boolean, {
		nullable: true,
		description: 'true = только задачи где type (string) is null',
	})
	@IsOptional()
	@IsBoolean()
	typeNull?: boolean;

	@Field(() => [Date], { nullable: true, description: 'Filter by dateCreate period [from, to]' })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	period?: [Date, Date];
}
