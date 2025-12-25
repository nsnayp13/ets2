import { ObjectType, Field, Int } from '@nestjs/graphql';
import { BigIntScalar } from '../../scalars/bigint.scalar';

/**
 * Account Output - GraphQL модель аккаунта
 *
 * @description Output модель для GraphQL API. Содержит только простые данные (ID и скалярные поля).
 * Связи (client, branch, contractorDefault, clientAccount) не включаются в Output модель.
 * Они разрешаются через ResolveField методы в резолвере, которые используют DataLoader для батчинга.
 *
 * Архитектурные принципы:
 * - Output модель содержит только простые данные без связей
 * - Все связи представлены как ID для последующего разрешения через ResolveField
 * - Использует GraphQL декораторы (@ObjectType, @Field)
 * - Маппится из Entity через соответствующий Mapper
 */
@ObjectType()
export class AccountOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	email?: string | null;

	@Field(() => BigIntScalar, { nullable: true })
	phone?: number | null;

	@Field({ nullable: true })
	active?: boolean;

	@Field({ nullable: true })
	apiEnabled?: boolean;

	@Field({ nullable: true })
	complexEnabled?: boolean;

	@Field({ nullable: true })
	hideCheap?: boolean;

	@Field(() => Int, { nullable: true })
	hideCheapValue?: number;

	@Field({ nullable: true })
	onlyLimitedOffers?: boolean;

	@Field(() => Int, { nullable: true })
	maxHitCount?: number | null;

	@Field(() => Int, { nullable: true })
	minOrderSum?: number;

	@Field(() => Int, { nullable: true })
	branchId?: number;

	@Field(() => Int, { nullable: true })
	contractorDefaultId?: number;

	@Field({ nullable: true })
	dateCreate?: Date;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	secondName?: string;

	@Field({ nullable: true })
	lastName?: string;

	@Field(() => Int, { nullable: true })
	discountId?: number;
}
