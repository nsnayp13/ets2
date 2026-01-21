import { TaskUpdateType, TaskID } from '@ets/service';
import { InputType, Field, Int, ID } from '@nestjs/graphql';
import { IsString, IsOptional, IsDate, IsInt, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Task Update Input - GraphQL InputType для обновления задачи
 *
 * @description Input модель для мутации обновления задачи.
 * userId берется из контекста (@UserCtx()) и не передается клиентом.
 * Все поля опциональны, кроме id.
 */
@InputType()
export class TaskUpdateInput implements Omit<TaskUpdateType, 'userId'> {
	@Field(() => ID)
	@IsString()
	id!: TaskID;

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

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	title?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	shortDescription?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	content?: string | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	typeId?: number;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateStart?: Date;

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

	@Field(() => Date, { nullable: true })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	dateWaitEnd?: Date;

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
