import { ObjectType, Field, Int } from '@nestjs/graphql';

/**
 * Client Output - GraphQL модель клиента
 *
 * @description Output модель для GraphQL API. Содержит только простые данные (ID и скалярные поля).
 * Связи (company, department, responsible, accounts, contractors) не включаются в Output модель.
 * Они разрешаются через ResolveField методы в резолвере, которые используют DataLoader для батчинга.
 *
 * Архитектурные принципы:
 * - Output модель содержит только простые данные без связей
 * - Все связи представлены как ID для последующего разрешения через ResolveField
 * - Использует GraphQL декораторы (@ObjectType, @Field)
 * - Маппится из Entity через соответствующий Mapper
 */
@ObjectType()
export class ClientOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int, { nullable: true })
	potential?: number | null;

	@Field(() => Int)
	companyId: number;

	@Field(() => Int)
	departmentId: number;

	@Field(() => Int)
	responsibleId: number;

	@Field(() => Int, { nullable: true })
	statusId?: number | null;

	@Field(() => String, { nullable: true })
	statusBrakComment?: string | null;

	@Field(() => Boolean, { nullable: true })
	completless?: boolean | null;

	@Field(() => String, { nullable: true })
	description?: string | null;

	@Field(() => Date, { nullable: true })
	accountFirstDateCreate?: Date | null;

	/** source_id из первой по dateCreate регистрации (аккаунта), где source_id заполнен */
	@Field(() => Int, { nullable: true })
	firstAccountSourceId?: number | null;

	@Field(() => Date, { nullable: true })
	meetingLastDateCreate?: Date | null;

	@Field(() => Date, { nullable: true })
	callFirstDate?: Date | null;

	@Field(() => Date, { nullable: true })
	callLastDate?: Date | null;

	@Field(() => Date, { nullable: true })
	callSuccessLastDate?: Date | null;

	@Field(() => Boolean)
	isHasAccountEnabled?: boolean;

	@Field(() => String, { nullable: true })
	pontentialLabel?: string | null;

	@Field(() => Date)
	createdAt: Date;

	@Field(() => Int, { nullable: true })
	infoFillPercent?: number | null;

	@Field(() => Boolean)
	companyHasRealization?: boolean;

	@Field(() => Int, { nullable: true })
	callDurationLast30Days?: number | null;

	@Field(() => Int, { nullable: true })
	monthsWithoutPurchase?: number | null;

	@Field(() => Number, { nullable: true })
	salesDynamics?: number | null;

	@Field(() => Date, { nullable: true })
	departmentCreatedDate?: Date | null;

	@Field(() => Date, { nullable: true })
	responsibleAssignedDate?: Date | null;

	@Field(() => Int, { nullable: true })
	purchaseFrequency?: number | null;

	@Field(() => Int, { nullable: true })
	monthsSinceCreation?: number | null;

	/** Процент пробоев (hit с text) по клиенту, совершённых менеджером (manager_id заполнен) за последние 90 дней (0–100 или null) */
	@Field(() => Number, { nullable: true })
	hitManagerPercent?: number | null;

	/** Максимум по аккаунтам клиента: последняя дата hit (hstry.hit) среди всех привязанных аккаунтов */
	@Field(() => Date, { nullable: true })
	lastActive?: Date | null;
}
