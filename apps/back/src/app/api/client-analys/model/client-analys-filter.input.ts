import { InputType, Field, Int } from '@nestjs/graphql';
import { IsArray, IsOptional, IsNumber, IsEnum } from 'class-validator';
import { ClientAnalysFilterType, ClientAnalysStatus } from '@ets/service';

/**
 * ClientAnalys Filter Input
 *
 * @description GraphQL InputType для фильтрации ClientAnalys.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует ClientAnalysFilterType из lib/service.
 */
@InputType()
export class ClientAnalysFilterInput implements ClientAnalysFilterType {
	@Field(() => [Int], { nullable: true, description: 'Filter by ClientAnalys IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Client IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];

	@Field(() => String, { nullable: true, description: 'Filter by status' })
	@IsOptional()
	@IsEnum(ClientAnalysStatus)
	status?: ClientAnalysStatus;
}
