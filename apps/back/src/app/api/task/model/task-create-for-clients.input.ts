import { InputType, Field, Int } from '@nestjs/graphql';
import { IsString, IsOptional, IsDate, IsBoolean, IsArray, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Task Create For Clients Input — создание задач по компаниям и/или аккаунтам.
 * Одна задача на одну сущность (company или account), один и тот же контент.
 * Ответственный: либо по клиенту (company.responsible / account->client.responsible), либо переданный userId.
 */
@InputType()
export class TaskCreateForClientsInput {
	@Field(() => [Int], { nullable: true, defaultValue: [] })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	companyIds?: number[];

	@Field(() => [Int], { nullable: true, defaultValue: [] })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	accountIds?: number[];

	@Field(() => [Int], { nullable: true, defaultValue: [] })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	clientIds?: number[];

	@Field()
	@IsString()
	title!: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	shortDescription?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	content?: string | null;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateDeadline?: Date | null;

	/** true = назначить ответственного по клиенту (company.responsible / client.responsible), иначе — переданный userId */
	@Field(() => Boolean, { defaultValue: true })
	@IsOptional()
	@IsBoolean()
	responsibleForClient?: boolean;

	/** Ответственный для всех задач, если responsibleForClient = false; иначе запасной, если по клиенту не найден */
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	userId?: number | null;
}
