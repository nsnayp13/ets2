import { InputType, Field, Int } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';

/**
 * Contact Filter Input - GraphQL Input для фильтрации контактов
 *
 * @description Input модель для фильтрации контактов в GraphQL Query.
 * Все поля опциональны - можно комбинировать любые фильтры.
 */
@InputType()
export class ContactFilterInput {
	@Field(() => [Int], { nullable: true, description: 'Фильтр по ID контактов' })
	@IsOptional()
	ids?: number[];

	@Field({ nullable: true, description: 'Фильтр по номеру телефона (точное совпадение)' })
	@IsOptional()
	@IsString()
	phone?: string;
}
