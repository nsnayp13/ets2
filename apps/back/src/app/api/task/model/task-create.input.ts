import { TaskCreateType } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsString, IsOptional, IsDate, IsInt, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Task Create Input - GraphQL InputType для создания задачи
 *
 * @description Input модель для мутации создания задачи.
 * userId берется из контекста (@UserCtx()) и не передается клиентом.
 */
@InputType()
export class TaskCreateInput implements Omit<TaskCreateType, 'userId'> {
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	ownerId?: number | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	entityTypeId?: number | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	entityId?: string | null;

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

	@Field(() => Int)
	@IsInt()
	typeId!: number;

	@Field(() => Date)
	@IsDate()
	@Type(() => Date)
	dateStart!: Date;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateDeadline?: Date | null;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateClose?: Date | null;

	@Field(() => Date)
	@IsDate()
	@Type(() => Date)
	dateWaitEnd!: Date;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	groupId?: string | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	priorityId?: number | null;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	forEveryClient?: boolean | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	type?: string | null;
}
