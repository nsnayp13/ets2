import { ClientPotentialQueryFilterType, ClientPotentialQueryID } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsArray, IsDate, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * ClientPotentialQuery Filter Input
 *
 * @description GraphQL InputType для фильтрации ClientPotentialQuery.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует ClientPotentialQueryFilterType из lib/service.
 */
@InputType()
export class ClientPotentialQueryFilterInput implements ClientPotentialQueryFilterType {
	@Field(() => [Int], { nullable: true, description: 'Filter by ClientPotentialQuery IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: ClientPotentialQueryID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Company Department IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	companyDepartmentIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by User IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	userIds?: number[];

	@Field(() => Boolean, { nullable: true, description: 'Filter by accepted status' })
	@IsOptional()
	@IsBoolean()
	accepted?: boolean;

	@Field(() => [Int], { nullable: true, description: 'Filter by Accepted User IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	acceptedUserIds?: number[];

	@Field(() => Date, { nullable: true, description: 'Filter by dateCreate' })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateCreate?: Date;

	@Field(() => Date, { nullable: true, description: 'Filter by acceptedDate' })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	acceptedDate?: Date;

	@Field(() => [Date], { nullable: true, description: 'Filter by dateCreate period [from, to]' })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	period?: [Date, Date];

	@Field(() => [Date], {
		nullable: true,
		description: 'Filter by acceptedDate period [from, to]',
	})
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	acceptedPeriod?: [Date, Date];
}
